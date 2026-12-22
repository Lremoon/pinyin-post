"""Print the same cut-out cards offered by the offline course. Needs Playwright and PyMuPDF."""
import argparse
from pathlib import Path

import pymupdf
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def print_sheet(page, day):
    page.evaluate("""n => {
      window.sheetReady = false;
      history.replaceState(null, "", "#lesson/" + n + "/cover");
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    }""", day)
    page.locator('[data-action="print-cards"]').dispatch_event("click")
    page.wait_for_function("window.sheetReady")
    page.evaluate("document.fonts.ready")
    cards = page.locator("#print-area .cut-card")
    if cards.count() < 2 or page.locator('.cut-card[data-type=art]:not(:has(img))').count():
        raise ValueError(f"Day {day}: check card images")
    if cards.evaluate_all("""nodes=>nodes.some(el => el.scrollWidth > el.clientWidth+2 ||
         el.scrollHeight > el.clientHeight+2 || (!el.textContent.trim() && !el.querySelector('svg,img')))"""):
        raise ValueError(f"Day {day}: blank card or overflow")
    data = page.pdf(prefer_css_page_size=True, print_background=True)
    page.evaluate("window.dispatchEvent(new Event('afterprint'))")
    return data


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "docs/pinyin-cards.pdf")
    parser.add_argument("--browser", help="Path to an installed Chrome or Chromium")
    args = parser.parse_args()
    with sync_playwright() as pw, pymupdf.open() as doc:
        browser = pw.chromium.launch(executable_path=args.browser)
        page = browser.new_page(reduced_motion="reduce")
        page.set_default_timeout(8000)
        page.emulate_media(media="print")
        # Only render the print view. Never open the system printer dialog.
        page.add_init_script("""window.print=()=>{
          window.dispatchEvent(new Event("beforeprint"));
          window.sheetReady=true;
        }""")
        page.goto((ROOT / "index.html").as_uri())
        toc = []
        for day in range(1, 85):
            data = print_sheet(page, day)
            title = page.locator("#print-area h1").text_content()
            if day % 7 == 1:
                toc.append([1, f"第 {(day-1)//7+1} 周", day])
            toc.append([2, f"第 {day} 课　{title}", day])
            with pymupdf.open(stream=data, filetype="pdf") as sheet:
                if len(sheet) != 1:
                    raise ValueError(f"Day {day}: not one A4 sheet")
                doc.insert_pdf(sheet, links=False, annots=False)
        browser.close()
        doc.set_toc(toc)
        doc.set_metadata({"title": "拼音邮局 · 前 84 课剪贴字卡"})
        args.output.parent.mkdir(parents=True, exist_ok=True)
        doc.save(args.output, garbage=4, deflate=True, use_objstms=1)
        print(f"已生成 {args.output}，共 {len(doc)} 页。")


if __name__ == "__main__":
    main()
