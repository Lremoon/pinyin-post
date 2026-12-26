"""Check the 112 parent demonstrations and 31 reader pages in both editions."""
import argparse

from playwright.sync_api import sync_playwright

from check_loading import ROOT, local_site


def playback(page, url):
    # Record the results of the real player. Do not substitute a speech engine
    # for missing audio: an isolated 发 in lesson 18 must always be fà.
    page.goto(url + "#lesson/18/tones")
    page.locator('[data-tab="4"]').click()
    page.evaluate("""()=>{
        const play=window.playLessonClip;
        window.plays=[];
        window.playLessonClip=async key=>{
            const entry={key,done:null};
            plays.push(entry);
            entry.done=await play(key);
            return entry.done;
        };
    }""")
    button = page.locator('#activity [data-action="speak-lesson"]')
    for summary in page.locator('#activity details:not([open]):has([data-action="speak-lesson"]) > summary').all():
        summary.click()

    def expect(*results):
        page.wait_for_function("n=>plays.length>=n && plays.every(p=>p.done!==null)", arg=len(results))
        actual = page.evaluate("plays.splice(0).map(p=>[p.key,p.done])")
        assert actual == list(results), actual

    button.click()
    expect(["py-fà", True], ["py-fó", True], ["py-fú", True])
    # Two clicks in one task make the interruption deterministic even on a
    # fast machine. The remaining items of the first sequence must not start.
    button.evaluate("""button=>{
        button.click();
        document.querySelector('[data-mail="tone-hear"][data-py="fā"]').dispatchEvent(
            new MouseEvent("click",{bubbles:true}));
    }""")
    expect(["py-fà", False], ["py-fā", True])

    page.goto(url + "#lesson/85/reading")
    words = page.locator(".paper-content .story-word")
    words.first.wait_for()
    first, second = words.evaluate_all("""([a,b])=>{
        // Hold the first network result until the new word has been selected.
        const load=window.courseMedia?.load;
        let release;
        const gate=new Promise(resolve=>{release=resolve;});
        if(load)courseMedia.load=key=>gate.then(()=>load(key));
        a.click(); a.click(); b.click();
        if(load)courseMedia.load=load;
        release();
        return [a.dataset.pronunciation,b.dataset.pronunciation];
    }""")
    assert words.nth(1).get_attribute("data-step") == "syllables"
    expect(["word-" + first, False])
    words.nth(1).click()
    expect(["word-" + second, True])

    page.goto(url + "#books")
    page.locator(".book").first.click()
    key = page.evaluate("""()=>{
        const day=JSON.parse(document.querySelector("#content-data").textContent).days.find(d=>d.book);
        document.querySelector('[data-action="speak-page"]').click();
        document.querySelector('[data-action="next-page"]').click();
        return day.readingClips[0][0];
    }""")
    expect([key, False])
    page.locator('[data-action="close-book"]').first.click()


def all_readings(page):
    # Exercise the real controls but complete each clip immediately for the
    # exhaustive traversal. Check both the bank and the per-lesson save plan.
    return page.evaluate(r"""async ()=>{
        const $=s=>document.querySelector(s);
        const {days}=JSON.parse($("#content-data").textContent);
        const index=$("#media-index") && JSON.parse($("#media-index").textContent);
        const bank=index?.entries || JSON.parse($("#lesson-audio-data").textContent);
        const books=new Map(), heard=[];
        // The traversal checks saved keys directly. Avoid starting and
        // cancelling 112 background downloads while switching lessons.
        const play=window.playLessonClip, media=window.courseMedia;
        if(media)window.courseMedia={...media,open(){},picture(){return "";}};
        window.playLessonClip=async key=>{heard.push(key);return true;};
        const check=(ok,msg)=>{if(!ok)throw Error(msg);};
        function go(hash){
            history.replaceState(null,"","#"+hash);
            window.dispatchEvent(new HashChangeEvent("hashchange"));
        }
        async function listen(button,keys,day){
            check(button,"Missing reading button on day "+day);
            heard.length=0;
            button.click();
            await new Promise(resolve=>setTimeout(resolve,0));
            check(JSON.stringify(heard)===JSON.stringify(keys),
                  "Day "+day+" expected "+keys+" heard "+heard);
            for(const key of keys){
                check(bank[key],"Missing recording "+key);
                if(index)check(index.days[day-1].includes(key),"Day "+day+" missing "+key);
            }
        }
        check(days.length===112,"Incomplete course");
        for(const d of days){
            const pages=[[d.read,d.meaning],...(d.extraPages||[])];
            check(d.readingClips?.length===pages.length &&
                  d.readingClips.every(keys=>Array.isArray(keys)&&keys.length),"Reading plan "+d.day);
            go("lesson/"+d.day+"/cover");
            $('[data-tab="4"]').click();
            await listen($('#activity [data-action="speak-lesson"]'),d.readingClips[0],d.day);
            if(!d.book)continue;
            if(!books.has(d.book))books.set(d.book,[]);
            pages.forEach(([read,meaning],i)=>books.get(d.book).push({
                read,meaning,keys:d.readingClips[i],day:d.day
            }));
        }
        go("books");
        let pages=0, words=0;
        const shelf=[...document.querySelectorAll(".book")];
        check(shelf.length===books.size,"Incomplete shelf");
        for(const book of shelf){
            const entries=books.get(book.querySelector(".book-title").textContent);
            book.click();
            for(const [i,{read,meaning,keys,day}] of entries.entries()){
                if(i)$('[data-action="next-page"]').click();
                const body=$("#reader-body");
                check(body.querySelector(".pin").textContent===read &&
                      body.querySelector(".story-hanzi").textContent===meaning,"Wrong page "+day);
                await listen(body.querySelector('[data-action="speak-page"]'),keys,day);
                const buttons=[...body.querySelectorAll(".story-word")];
                check(buttons.length && buttons.map(b=>b.dataset.hanzi).join("")===
                      meaning.match(/\p{Script=Han}/gu).join(""),"Word alignment "+day);
                for(const b of buttons){
                    const key="word-"+b.textContent.toLowerCase().normalize("NFC").replaceAll("’","'");
                    heard.length=0;
                    b.click();
                    check(!heard.length && b.dataset.step==="syllables" &&
                          b.children.length===[...b.dataset.hanzi].length,"Word split "+key);
                    b.click();
                    check(heard.length===1 && heard[0]===key && bank[key],"Word playback "+key);
                    if(index)check(index.days[day-1].includes(key),"Day "+day+" missing "+key);
                    words++;
                }
                pages++;
            }
            $("#reader-body [data-action=close-book]").click();
        }
        check(pages===31,"Missing book pages");
        if(media)window.courseMedia=media;
        window.playLessonClip=play;
        return {lessons:days.length,pages,words};
    }""")


def decode_recordings(page):
    """Use the real network loader and Chrome's decoder without audible playback."""
    return page.evaluate("""async ()=>{
        const {entries}=JSON.parse(document.querySelector("#media-index").textContent);
        const keys=Object.keys(entries).filter(key=>!key.startsWith("art-"));
        const audio=new OfflineAudioContext(1,1,24000);
        for(let start=0;start<keys.length;start+=4){
            await Promise.all(keys.slice(start,start+4).map(async key=>{
                const blob=await courseMedia.load(key);
                const recording=await audio.decodeAudioData(await blob.arrayBuffer());
                const samples=recording.getChannelData(0);
                let power=0;
                for(const sample of samples)power+=sample*sample;
                if(!(recording.duration>=0.15 && power/samples.length>0.0001))
                    throw Error("Short or silent recording: "+key);
            }));
        }
        return keys.length;
    }""")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", help="Installed Chrome/Chromium executable")
    args = parser.parse_args()
    with sync_playwright() as pw, local_site() as site:
        browser = pw.chromium.launch(executable_path=args.browser)
        for url in (site, (ROOT / "offline.html").as_uri()):
            page = browser.new_page(reduced_motion="reduce")
            page.set_default_timeout(10000)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.add_init_script("""window.systemReadings=[];
                if(window.speechSynthesis)
                    speechSynthesis.speak=u=>systemReadings.push(u.text);""")
            if url == site:
                # Keep this download separate from rapid lesson changes that cancel transfers.
                page.goto(site + "#guide")
                print("Downloaded, verified and decoded", decode_recordings(page), "recordings", flush=True)
            playback(page, url)
            result = all_readings(page)
            assert not page.evaluate("systemReadings"), "Unexpected device speech"
            assert not errors, errors[:5]
            print(url, result, "real fà fó fú and interruptions passed", flush=True)
            page.close()
        browser.close()


if __name__ == "__main__":
    main()
