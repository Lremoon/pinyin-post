"""Browser regression for the packaged 112-lesson course. Requires Playwright."""
import argparse
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
V1 = "pinyin-post.progress.v1"
V2 = "pinyin-post.progress.v2"


def progress(page, url):
    original = {"last": 14, "records": {"3": "solo", "13": "together", "15": "viewed", "53": "solo"}}
    page.goto(url)
    page.wait_for_selector(".big-envelope")  # file:// index.html redirects to the offline edition.
    page.evaluate("([key,data])=>localStorage.setItem(key,JSON.stringify(data))", [V1, original])
    page.evaluate("key=>localStorage.removeItem(key)", V2)
    page.reload()
    state = lambda key: page.evaluate("k=>JSON.parse(localStorage.getItem(k))", key)
    current = state(V2)
    assert current["last"] == 15 and current["records"] == {"3": "solo"}, current
    assert current["legacy"] == {"13": "together", "15": "viewed", "53": "solo"}
    assert state(V1) == original
    page.locator(".big-envelope").click()
    page.wait_for_selector(".paper-content.scene")
    page.reload()
    assert page.locator(".paper-content.scene").count() == 1
    assert page.locator('button[data-tab="1"][aria-pressed="true"]').count() == 1
    assert not page.locator('button[data-tab="0"]').count()
    # The old b deck had a warm-up at index 1. A bookmark for the fourth card
    # must still land on the same blend, even across a second reload.
    old = {k: v for k, v in current.items() if k != "deck"}
    old["page"] = 4
    page.evaluate("([key,data])=>localStorage.setItem(key,JSON.stringify(data))", [V2, old])
    for _ in range(2):
        page.reload()
        page.wait_for_selector(".paper-content.blend")
        assert state(V2)["page"] == 3
    bookmark = state(V2)
    page.locator('.desk-tools a').click()
    page.locator('a[href="#reviews"]').click()
    page.locator('a[href="#review/14"]').click()
    page.wait_for_selector(".paper-content.group")
    page.locator('[data-mail="hear"][data-index="1"]').click()
    page.locator('.mail-footer [data-mail="next"]').click()
    assert state(V2) == bookmark
    page.locator('.desk-tools a[href="#today"]').click()
    page.wait_for_selector(".paper-content.blend")
    assert state(V2) == bookmark
    page.goto(url + "#review/19")
    page.locator('.group-sample[data-py="bā"]').click()
    page.locator('[data-mail="hear"][data-index="1"]').click()
    assert page.locator('.group-sample[data-py="pī"]').count() == 1
    page.goto(url + "#review/19/reading")
    page.wait_for_selector(".paper-content.reading")
    for _ in range(5):
        advance = page.locator(".mail-footer [data-mail=next]")
        last_card = "收信" in advance.inner_text()
        advance.click()
        if last_card:
            break
    page.wait_for_selector('.mail-footer a[href="#reviews"]')
    assert state(V2) == bookmark
    page.locator('[href="#guide"]').click()
    page.locator('.sound-link').click()
    page.wait_for_selector(".sound-table")
    assert page.locator('.sound-table button').count() == 24
    assert page.evaluate("""()=>{
        const index=document.querySelector('#media-index');
        const bank=JSON.parse((index||document.querySelector('#lesson-audio-data')).textContent);
        const clip=py=>index?bank.entries["py-"+py][3]:bank["py-"+py];
        for(const button of document.querySelectorAll(".sample"))if(!clip(button.dataset.py))return false;
        return clip("o")===clip("ō") && clip("ō")!==clip("ōu") && clip("ō")!==clip("bō")
          && clip("ī")===clip("yī") && clip("ū")===clip("wū") && clip("ǘ")===clip("yú");
    }""")
    assert state(V2) == bookmark
    page.locator('.sound-head a').click()
    page.wait_for_selector("#import-file", state="attached")
    page.locator("details:has(#import-file) summary").click()
    with page.expect_download() as handle:
        page.locator('[data-action="export"]').click()
    data = json.loads(handle.value.path().read_text())
    assert data["format"] == "pinyin-post-2" and data["legacy"] == current["legacy"]
    for version in ({"format": "pinyin-post-1", **original}, data):
        page.evaluate("document.getElementById('transfer-state').textContent=''")
        page.locator("#import-file").set_input_files({
            "name": "progress.json", "mimeType": "application/json",
            "buffer": json.dumps(version).encode()})
        page.wait_for_function("document.getElementById('transfer-state').textContent.includes('已合并')")
        assert state(V2)["records"] == current["records"]
        assert state(V2)["legacy"] == current["legacy"]


def course(page):
    # Traverse the real UI and replace playback only for these rapid interactions.
    # Every requested clip is required to exist, including retry/whole-word cues.
    return page.evaluate(r"""async () => {
      const $=s=>document.querySelector(s);
      const all=s=>Array.from(document.querySelectorAll(s));
      const data=JSON.parse($("#content-data").textContent);
      const manifest=$("#media-index") && JSON.parse($("#media-index").textContent);
      const clips=manifest?.entries || JSON.parse($("#lesson-audio-data").textContent);
      for(const [py,[art,caption]] of Object.entries(data.illustrations)){
        if(!window.coursePicture(art,caption).includes("<svg"))throw Error("Missing illustration "+py);
      }
      const heard=[];
      const drawn=[];
      const picture=window.courseMedia?.picture;
      if(picture)window.courseMedia.picture=(ref,...args)=>{
        drawn.push("art-"+ref);
        return picture(ref,...args);
      };
      let day=0, kind="cover", count=0, rounds=0, joins=0, pages=0;
      function check(ok,msg) {
        if(!ok) throw Error(day+" / "+kind+" / "+msg);
      }
      const click = el => {
        check(el, "missing control");
        el.dispatchEvent(new MouseEvent("click",{bubbles:true}));
      };
      const act = name => click($('[data-practice="'+name+'"]'));
      const mail = name => click($('[data-mail="'+name+'"]'));
      const realPlay = window.playLessonClip;
      window.stopLessonClip();
      window.playLessonClip = async key=>{heard.push(key);return true;};
      const flush=async()=>{await Promise.resolve();await Promise.resolve();await Promise.resolve();};
      const label = el=>el.getAttribute("aria-label");
      const py = el=>label(el.querySelector("svg"));
      function fit() {
        const sheet=$(".letter-page").getBoundingClientRect();
        for(const tile of all(".practice-slot button,.joined,.sound-part,.small-meaning svg[role=img],.whole-key,.quiz-model,.tone-tabs button,.image-options svg[role=img]")){
          const box=tile.getBoundingClientRect();
          check(box.width>4 && box.height>8, tile.className+" collapsed");
          check(box.left>=sheet.left-2 && box.right<=sheet.right+2 && box.top>=sheet.top-2 && box.bottom<=sheet.bottom+2,
            "overflow "+tile.className+" "+Math.floor(box.width)+"x"+Math.floor(box.height));
          if(tile.matches(".read-options button")) check(tile.scrollWidth<=tile.clientWidth+2,"clipped "+label(tile));
        }
      }
      function go(where){
        history.replaceState(null,"","#lesson/"+day+"/"+where);
        window.dispatchEvent(new HashChangeEvent("hashchange"));
      }
      for(const d of data.days) {
        day=d.day;
        // WebKit rate-limits push/replaceState while running this rapid traversal.
        if(navigator.vendor==="Apple Computer, Inc.")await new Promise(resolve=>setTimeout(resolve,120));
        go("cover");
        if(day>=85 && day%7===0)check(!$(".big-envelope image"), "cold read cover reveals the picture");
        click($(".big-envelope"));
        const seen=[];
        for(let n=0;n<24;n++) {
          const paper=$(".paper-content");
          check(paper, "lost the letter");
          kind=paper.classList[1];
          count++;seen.push(kind);
          await flush();
          fit();
          if(day<=14) check(!/[yw]/i.test(paper.innerText), "premature y/w spelling");
          if(kind==="blend"){
            for(const [i,row] of d.blends.entries()){
              act("pick-"+i);
              check(py($(".joined"))===row.sound, "wrong join "+row.sound);
              check(!$(".small-meaning"),"picture before reading");
              act("hear");await flush();
              check(heard.at(-1)==="py-"+row.sound,"wrong sound");
              fit();joins++;
            }
            check(all(".pick-rack .tried").length===d.blends.length, "lost a blend");
            act("restart");check(!$(".joined"),"restart failed");
          }
          if(kind==="whole"){
            mail("tone-hear");
            check(heard.at(-1)==="py-"+$(".whole-row [data-py]").dataset.py,"wrong whole syllable");
          }
          if(kind==="group"){
            for(const [i,sample] of d.reviewSamples.entries()){
              click($('[data-mail="hear"][data-index="'+i+'"]'));
              if($(".group-sample"))click($(".group-sample"));
              check(heard.at(-1)==="py-"+sample,"wrong review sample");
            }
          }
          if(kind==="scene" || kind==="examples"){
            for(const key of all('[data-mail="select"]'))click($('[data-mail="select"][data-index="'+key.dataset.index+'"]'));
          }
          if(kind==="flip"){
            for(const [i,[a,b]] of d.flips.entries()){
              act("flip-"+i);check(heard.at(-1)==="py-"+a,"wrong flip front");
              act("back");check(heard.at(-1)==="py-"+b && $(".small-meaning"),"wrong back");
              fit();act("hear");await flush();
              check(heard.slice(-2).join()==="py-"+a+",py-"+b,"wrong sound pair");
            }
          }
          if(kind==="tones"){
            for(const base of Object.keys(d.toneRows||{"":true})){
              if(base) click($('[data-base="'+base+'"]'));
              const cards=all('[data-mail="tone-hear"]');
              if(base) check(cards.map(el=>el.dataset.py).join()===d.toneRows[base].join(),"wrong four tones");
              for(const card of cards){click(card);check(heard.at(-1)==="py-"+card.dataset.py,"wrong tone");}
              fit();
            }
          }
          if(kind==="examples"){
            const items=all(".example-art");
            check(items.length>0 && items.every(el=>el.querySelector("svg[role=img]")),"missing sample picture");
            for(let i=0;i<items.length;i++) {
              click(all(".example-art")[i]);
              check(heard.at(-1)==="py-"+py($(".example-focus .example-sound")),"mismatched sample");
              mail("overview");
            }
          }
          if(kind==="pictureQuiz"){
            click($("[data-picture-play]"));
            const card=$('[data-picture-choice="'+d.correct+'"]');
            click(card);check(card.classList.contains("first-correct"), "picture choice");
          }
          if(kind==="reading"&&d.book){
            const detail=$(".paper-content .story-translation");
            check(detail && !detail.open && !detail.querySelector("p").checkVisibility(),"revealed Hanzi");
            check($(".paper-content .story-toggle").getAttribute("aria-expanded")==="false","revealed art");
            check(all(".paper-content .story-word").length,"no word cues");
            for(const word of all(".paper-content .story-word")){
              click(word);check(word.dataset.step==="syllables","syllable cue");
              click(word);check(heard.at(-1)==="word-"+word.dataset.pronunciation,"wrong word reading");
            }
            pages++;
          }
          if(["listen","pictures","challenge"].includes(kind)){
            const total=kind==="challenge"?1:d[kind].length;
            const tried=new Set();
            for(let i=0;i<total;i++){
              await flush();
              const answer=kind==="pictures"?py($(".quiz-model")):kind==="challenge"?d.challenge[1]:heard.at(-1).slice(3);
              if(kind==="challenge")check(heard.at(-1)==="ask-"+d.challenge[0],"missing question");
              check(!tried.has(answer),"duplicate question");tried.add(answer);
              const expected=kind==="pictures"?data.illustrations[answer][1]:answer;
              const options=all('[data-practice^="answer-"]');
              check(options.length>=2 && new Set(options.map(label)).size===options.length,"ambiguous options");
              const correct=options.find(el=>label(el)===expected);
              check(correct,"missing "+expected);
              click(options.find(el=>el!==correct));await flush();
              check(!$(".practice-slot .tried") && !$(".next-round"),"miss skipped task");
              click(correct);await flush();fit();rounds++;
              check($(".practice-slot .tried"),"missing feedback");
              if (i+1<total) act("more");
            }
            act("restart");check(!$(".practice-slot .tried"),"quiz restart failed");
            if(kind==="listen" && d.transfer) {
              for(let index=0;index<d.transfer.length;index++){
                await flush();
                const target=heard.at(-1).slice(3);
                const cards=all('[data-practice^="answer-"]');
                check(cards.every(card=>d.transfer.includes(label(card))),"mixed tones on replay");
                click(cards.find(card=>label(card)===target));await flush();rounds++;
                if(index+1<d.transfer.length)act("more");
              }
            }
          }
          if(kind==="send"){
            click($("[data-wish='0']"));click($("[data-stamp='1']"));click($("[data-step=check]"));
            click($("[data-step=stamp]"));click($("[data-stamp='0']"));click($("[data-step=check]"));
            check($("[data-step=wish]"), "couldn't retry sending");
          }
          const next=$('.mail-footer [data-mail="next"]');
          if(next.textContent.includes("收信"))break;
          click(next);
        }
        check(seen.length<24 && seen.includes("stroke") && seen.includes("reading"),"incomplete route");
        check(!d.warm && !seen.includes("warm"),"unexpected previous lesson");
        if(day===15)check(seen.slice(0,4).join()==="scene,mouth,blend,tones","b lesson order");
        check(seen.filter(s=>s==="reading").length===1+(d.extraPages?.length||0),"reading count");
        for(const [key,step] of [["blends","blend"],["flips","flip"],["listen","listen"],["pictures","pictures"],["challenge","challenge"]])
          check(seen.filter(s=>s===step).length===Number(!!d[key]),"activity count "+key);
        for(const key of heard)check(clips[key],"missing audio "+key);
        if(manifest){
          const saved=new Set(manifest.days[day-1]);
          for(const key of [...heard,...drawn])check(saved.has(key),"missing from offline lesson "+key);
        }
        heard.length=0;
        drawn.length=0;
      }
      if(picture)window.courseMedia.picture=picture;
      window.playLessonClip=realPlay;
      check(pages===31,"reader page count");
      return {lessons:day,cards:count,questions:rounds,joins,storyPages:pages};
    }""")


def interaction(page, url):
    page.goto(url + "#lesson/15/blend")
    page.wait_for_selector(".draggable")
    page.locator(".draggable").drag_to(page.locator('[data-practice="pick-2"]'))
    assert page.locator(".joined svg").get_attribute("aria-label") == "bǐ"
    page.locator('[data-practice="hear"]').click()
    assert page.locator(".small-meaning svg").first.get_attribute("aria-label") == "笔"
    page.wait_for_function("!document.querySelector('.playing')")
    assert not page.locator(".practice-status").inner_text()
    page.locator('.mail-footer [data-mail="next"]').click()
    page.locator('[data-base="bo"]').click()
    page.locator('[data-py="bō"]').press("Enter")
    assert page.locator('[data-py="bō"].sounding').count() == 1
    page.locator('[data-mail="prev"]').click()
    assert page.locator(".joined svg").get_attribute("aria-label") == "bǐ"
    page.goto(url + "#lesson/55/flip")
    page.locator('[data-practice="back"]').click()
    assert page.locator('[data-practice="back"]').get_attribute("aria-label") == "yú"
    assert page.locator(".small-meaning").bounding_box()["width"] > 20
    page.goto(url + "#lesson/112/stroke")
    page.locator('.mail-footer [data-mail="next"]').click()
    page.wait_for_selector(".letter-shut")
    assert page.evaluate("k=>JSON.parse(localStorage.getItem(k)).records[112]", V2) == "viewed"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", help="Installed Chrome/Chromium executable")
    parser.add_argument("--webkit", action="store_true", help="Use Playwright's WebKit browser")
    parser.add_argument("--url", default=(ROOT / "offline.html").as_uri())
    args = parser.parse_args()
    errors = []
    with sync_playwright() as pw:
        browser = pw.webkit.launch() if args.webkit else pw.chromium.launch(executable_path=args.browser)
        page = browser.new_page(reduced_motion="reduce", accept_downloads=True)
        page.set_default_timeout(8000)
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.on("console", lambda msg: errors.append(msg.text[:320]) if msg.type == "error" else None)
        progress(page, args.url)
        print("Progress migration, import, export and resume passed", flush=True)
        interaction(page, args.url)
        print("Drag, real playback, keyboard, flip and completion passed", flush=True)
        for width, height in [(360, 640), (1280, 800)]:
            page.set_viewport_size({"width": width, "height": height})
            print(width, course(page), flush=True)
        browser.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    main()
