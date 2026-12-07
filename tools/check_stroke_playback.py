"""Browser regression for lesson 7. Requires Pillow and Playwright with Chromium.

Run after tools/build.py. Use --browser PATH to test an installed Chrome or Edge.
"""
import argparse
from io import BytesIO
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright


def ink_pixels(film, color):
    image = Image.open(BytesIO(film.screenshot())).convert("RGB")
    return sum(
        count for count, rgb in image.getcolors(image.width * image.height) if rgb == color
    )


def check_page(page, parent_tab):
    page.clock.install(time=0)
    page.clock.pause_at(1000)
    page.goto((Path(__file__).resolve().parents[1] / "index.html").as_uri() + "#lesson/7/stroke")
    if parent_tab:
        page.get_by_role("button", name="写一写", exact=True).click()
    player = page.locator("#activity .stroke-player" if parent_tab else "#envelope-host .stroke-player")
    player.get_by_role("button", name="ǒ", exact=True).click()
    film = player.locator(".writing-film")
    step = player.locator(".writing-controls [data-ink=step]")
    film.scroll_into_view_if_needed()
    for i, color in enumerate([(166, 53, 54), (36, 93, 145)]):
        assert ink_pixels(film, color) == 0
        step.dispatch_event("click")
        samples = []
        for sample in range(4):
            if sample == 3:
                page.clock.run_for(450)
                assert film.locator(".pyp-writing").count() == 1
                page.clock.run_for(75)
            else:
                page.clock.run_for(500)
            samples.append(ink_pixels(film, color))
            # A physical tap can still arrive while a control is aria-disabled.
            if len(samples) == 1:
                film.dispatch_event("click")
        assert 0 < samples[0] < samples[1] < samples[2] < samples[3], samples
        assert samples[0] < .45 * samples[-1] and samples[2] > .55 * samples[-1], samples
        assert film.locator(".pyp-written").count() == i + 1
        page.clock.run_for(600)
        assert film.locator(".pyp-written").count() == i + 1
        assert film.locator(".pyp-writing").count() == 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser")
    args = parser.parse_args()
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=args.browser)
        for motion in ("reduce", "no-preference"):
            for parent_tab in (False, True):
                page = browser.new_page(reduced_motion=motion)
                check_page(page, parent_tab)
                page.close()
                print(motion, "写一写" if parent_tab else "信封", "passed")
        browser.close()
