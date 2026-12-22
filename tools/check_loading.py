"""Check cold load, real sounds, interruption, proxy fallback and offline launch."""
import argparse
from contextlib import contextmanager
from http.server import ThreadingHTTPServer
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

from serve import CourseHandler, ROOT


class QuietServer(CourseHandler):
    def log_message(self, *args):
        pass


@contextmanager
def local_site():
    with ThreadingHTTPServer(("127.0.0.1", 0), QuietServer) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/"
        finally:
            server.shutdown()
            thread.join()


def device(browser, *, intercept=False):
    context = browser.new_context(is_mobile=True, has_touch=True, reduced_motion="reduce",
                                  service_workers="block" if intercept else "allow",
                                  viewport={"width": 390, "height": 844})
    context.set_default_timeout(30000)
    return context


def tap_clip(page):
    page.locator('[data-practice="pick-2"]').tap()
    page.locator('[data-practice="hear"]').tap()
    page.wait_for_selector(".small-meaning image[href]")
    page.wait_for_function("!document.querySelector('.practice-speak.playing')")
    assert not page.locator(".practice-status").inner_text()
    assert page.evaluate("window.playLessonClip('py-bǐ')") is True


def slow_course(browser, url, limited):
    with device(browser) as context:
        page = context.new_page()
        errors, responses = [], []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.on("response", lambda res: responses.append(res)
                if "/assets/media/" in res.url else None)
        if limited:
            client = context.new_cdp_session(page)
            client.send("Network.enable")
            client.send("Network.emulateNetworkConditions",
                        {"offline": False, "latency": 150, "downloadThroughput": 125000, "uploadThroughput": 64000})
        page.add_init_script("""const observer = new MutationObserver(()=>{
            if (!document.querySelector(".big-envelope")) return;
            window.coverReady = performance.now(); observer.disconnect();
        }); observer.observe(document,{subtree:true,childList:true});""")
        page.goto(url + "#lesson/15/cover", wait_until="commit")
        page.wait_for_function("window.coverReady>0")
        page.locator(".big-envelope").tap()
        page.wait_for_selector("[data-media=saved] .paper-content.scene")
        metrics = page.evaluate("""()=>({
            coverMs:Math.round(window.coverReady), savedMs:Math.round(performance.now()),
            page:performance.getEntriesByType('navigation')[0].encodedBodySize,
            media:performance.getEntriesByType('resource').filter(r=>r.name.includes('/assets/media/'))
                .reduce((n,r)=>n+r.encodedBodySize,0)
        })""")
        print("Lesson 15", metrics, flush=True)
        assert 0 < metrics["page"] < 205000 and 0 < metrics["media"] < 350000
        assert 1 <= len(responses) <= 8 and all(r.status == 206 for r in responses)
        assert all(r.request.headers.get("range", "").startswith("bytes=") for r in responses)
        page.goto(url + "#weeks/3")
        page.locator(".week-save button").tap()
        page.wait_for_selector('.week-save button:text("本周已存好")')
        # Launch a new tab with no network. It must use saved data, not the
        # previously loaded page's in-memory blobs or a browser history snapshot.
        page.close()
        context.set_offline(True)
        page = context.new_page()
        page.on("pageerror", lambda err: errors.append(str(err)))
        opened = page.goto(url + "#today")
        assert opened.from_service_worker
        page.wait_for_selector("[data-media=saved] .paper-content.scene")
        print("Offline resume (ms)", round(page.evaluate("performance.now()")), flush=True)
        for day in range(15, 22):
            page.goto(url + f"#lesson/{day}/cover")
            page.wait_for_selector(f'[data-media=saved] .lesson-kicker:text("第 {day} 课")')
        page.goto(url + "#lesson/17/blend")
        page.wait_for_selector(".blend")
        tap_clip(page)
        page.goto(url + "#lesson/55/flip")
        page.wait_for_selector("[data-media=failed] [data-retry-media]")
        context.set_offline(False)
        page.wait_for_selector("[data-media=saved] .flip")
        page.locator('[data-practice="back"]').tap()
        page.wait_for_selector(".small-meaning image[href]")
        assert page.locator('[data-practice="back"]').get_attribute("aria-label") == "yú"
        assert not errors, errors
        print("Full offline week, progress and reconnection passed", flush=True)


def vowel_samples(browser, url):
    with device(browser) as context:
        page = context.new_page()
        direct = url + "?v=sounds"
        page.goto(direct + "#guide/sounds")
        page.wait_for_selector(".sound-pair")
        assert not page.evaluate("performance.getEntriesByType('resource').some(r=>r.name.includes('/assets/media/'))")
        # Observe actual playback promises, including the offline replay.
        observe = """()=>{
            const play=window.playLessonClip;
            window.playLessonClip=key=>{
                window.sampleKey=key;
                return window.sampleDone=play(key);
            };
        }"""
        page.evaluate(observe)
        for sound in ("ō", "ōu", "bō"):
            page.locator(f'.sample[data-py="{sound}"]').first.tap()
            assert page.evaluate("window.sampleKey") == "py-" + sound
            assert page.evaluate("window.sampleDone") is True
        page.goto(direct + "#review/14")
        page.wait_for_selector("[data-media=saved] .group")
        page.close()
        context.set_offline(True)
        page = context.new_page()
        assert page.goto(direct + "#review/14").from_service_worker
        page.wait_for_selector("[data-media=saved] .group")
        page.evaluate(observe)
        page.locator('.group-card[data-index="1"]').tap()
        assert page.evaluate("window.sampleKey") == "py-o"
        assert page.evaluate("window.sampleDone") is True
        print("On-demand ō, ōu, bō and offline review o passed", flush=True)


def mouth_video(browser, url):
    # Exercise touch targets and native controls without relying on a remote site.
    with device(browser, intercept=True) as context:
        page = context.new_page()
        attempts = []
        def unavailable(route):
            attempts.append(route.request.url)
            route.abort()
        page.route("**/*.mp4", unavailable)
        page.goto(url + "#lesson/15/mouth")
        page.locator(".paper-corner").tap()
        assert page.locator(".mouth").count() and not attempts
        for target in (".mouth-slot svg", '.on-paper[data-mail="video"]'):
            page.locator(target).first.tap()
            page.wait_for_selector(".mouth-slot a")
            assert attempts[-1].endswith("/f-s01.mp4")
            count = len(attempts)
            page.locator('.mouth-slot [data-mail="video"]').tap()
            page.wait_for_selector(".mouth-slot a")
            assert len(attempts) > count
            page.locator('[data-mail="diagram"]').tap()
            page.wait_for_selector(".mouth-slot svg")
        page.evaluate("""()=>{
            document.querySelector('.on-paper').click();
            const player=document.querySelector('.mouth-slot video');
            player.dispatchEvent(new MouseEvent("click",{bubbles:true}));
            player.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowRight",bubbles:true}));
        }""")
        assert page.locator(".paper-content.mouth").count() == 1
        page.locator(".mail-footer [data-mail=next]").tap()
        page.wait_for_selector(".paper-content.blend")
        for day, vowel in [(8, "i"), (9, "u"), (10, "ü")]:
            page.goto(url + f"#lesson/{day}/mouth")
            page.wait_for_selector(".mouth-slot")
            label = page.evaluate("""()=>{
                document.querySelector('.on-paper').click();
                return document.querySelector('video').getAttribute('aria-label');
            }""")
            assert label == vowel + " 的真人示范", label
        print("Video, diagram, controls, fallback and retry stayed on the mouth card", flush=True)


def interrupted(browser, url):
    with device(browser, intercept=True) as context:
        page = context.new_page()
        requests = []
        broken = True

        def partial(route):
            request = route.request
            header = request.headers["range"]
            start, end = map(int, header[6:].split("-"))
            data = (ROOT / "assets/media/15-28.zip").read_bytes()
            requests.append(start)
            fragment = data[start:end+1]
            if broken:
                # Deliver the beginning of a lesson, then cut the connection.
                fragment = fragment[:60000]
            route.fulfill(status=206, body=fragment, headers={
                "Content-Type": "application/zip", "Content-Range": f"bytes {start}-{end}/{len(data)}"})

        page.route("**/assets/media/15-28.zip*", partial)
        page.goto(url + "#lesson/15/cover")
        page.wait_for_selector("[data-media=failed]")
        broken = False
        page.locator("[data-retry-media]").tap()
        page.wait_for_selector("[data-media=ready]")
        assert requests[-1] > requests[0], requests
        page.goto(url + "#lesson/15/blend")
        tap_clip(page)
        print("Partial transfer, retry of missing clips only and playback passed", flush=True)


def proxy(browser, url):
    with device(browser, intercept=True) as context:
        page = context.new_page()

        def no_range(route):
            name = urlsplit(route.request.url).path.split("/")[-1]
            route.fulfill(status=200, path=ROOT / "assets/media" / name)

        page.route("**/assets/media/*", no_range)
        page.goto(url + "#lesson/15/blend")
        page.wait_for_selector("[data-media=ready]")
        tap_clip(page)
        print("Proxy ignoring Range passed", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", help="Path to an installed Chrome/Chromium")
    parser.add_argument("--webkit", action="store_true")
    parser.add_argument("--url", help="Also check a live HTTPS site")
    args = parser.parse_args()
    with sync_playwright() as pw, local_site() as url:
        browser = pw.webkit.launch() if args.webkit else pw.chromium.launch(executable_path=args.browser)
        slow_course(browser, url, not args.webkit)
        vowel_samples(browser, url)
        mouth_video(browser, url)
        interrupted(browser, url)
        proxy(browser, url)
        if args.url:
            slow_course(browser, args.url, False)
        browser.close()


if __name__ == "__main__":
    main()
