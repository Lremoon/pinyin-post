"""Build the fast website and the self-contained, downloadable edition."""
from pathlib import Path
from collections import Counter
import base64
import json
import re
from gzip import compress
from practice import compile_practice
from web_media import pack_media

ROOT = Path(__file__).resolve().parents[1]

def course_data():
    data = json.loads((ROOT / "data/course.json").read_text(encoding="utf-8"))
    phonics = json.loads((ROOT / "data/phonics.json").read_text(encoding="utf-8"))
    days = []
    for path in sorted((ROOT / "data").glob("days-*.json")):
        days.extend(json.loads(path.read_text(encoding="utf-8")))
    if [d["day"] for d in days] != list(range(1, 113)) or len(data["weeks"]) != 16:
        raise ValueError("Expected 112 consecutively numbered lessons and 16 weeks")
    keys = "title focus goal review teach game write trace read meaning question answer pick check help".split()
    for d in days:
        for key in keys:
            if not isinstance(d.get(key), str) or not d[key].strip():
                raise ValueError(f"Day {d['day']}: empty {key}")
        if len(d["choices"]) != 3 or len(set(d["choices"])) != 3 or d["correct"] not in range(3):
            raise ValueError(f"Day {d['day']}: check the quiz")
        if "writeModels" in d:
            models = d["writeModels"]
            if (not isinstance(models, list) or not models
                    or not all(isinstance(model, str) and model.strip() for model in models)
                    or len(set(models)) != len(models)):
                raise ValueError(f"Day {d['day']}: check the writing models")
        if d["day"] >= 85 and (not d.get("book") or not isinstance(d.get("page"), int)):
            raise ValueError(f"Day {d['day']}: missing reader metadata")
        if not d.get("book"):
            targets = d.get("envelopeReview") or d.get("envelopeTargets") or [d.get("envelopeSound") or d.get("envelopeKey")]
            if any(target not in phonics for target in targets):
                raise ValueError(f"Day {d['day']}: missing phonics card for {targets}")
    if len(days[-1].get("extraPages", [])) != 3:
        raise ValueError("The final unfamiliar reader needs four pages")
    data["phonics"] = phonics
    data["days"] = days
    return data

def main():
    data = course_data()
    needed_practice = compile_practice(data)
    template = (ROOT / "src/template.html").read_text(encoding="utf-8")
    for token, name in (
        ("/*__STYLE__*/", "style.css"), ("/*__HAND__*/", "handwriting.js"), ("/*__SCENES__*/", "scenes.js"),
        ("/*__PICTURES__*/", "pictures.js"), ("/*__MOUTH__*/", "mouth.js"), ("/*__AUDIO_PLAYER__*/", "lesson-audio.js"),
        ("/*__FIRST_GAMES__*/", "first-games.js"), ("/*__FIRST_GAMES_CSS__*/", "first-games.css"),
        ("/*__BLEND__*/", "blend.js"), ("/*__PRACTICE_CSS__*/", "practice.css"),
        ("/*__SEND_LETTER__*/", "send-letter.js"),
        ("/*__STORY_WORDS__*/", "story-words.js"), ("/*__STORY_WORDS_CSS__*/", "story-words.css"),
        ("/*__RETELL__*/", "retell.js"),
        ("/*__LETTER__*/", "envelope.js"), ("/*__DESK__*/", "envelope.css"), ("/*__APP__*/", "app.js")
    ):
        template = template.replace(token, (ROOT / "src" / name).read_text(encoding="utf-8"))
    for weight in ("Regular", "Bold"):
        font_path = f"assets/fonts/PinyinPost-{weight}.woff2"
        encoded = base64.b64encode((ROOT / font_path).read_bytes()).decode("ascii")
        template = template.replace(f"../{font_path}", f"data:font/woff2;base64,{encoded}")
    reader_bank = json.loads((ROOT / "assets/audio/lesson-clips.json").read_text(encoding="utf-8"))
    clips = {key: clip for key, clip in reader_bank.items() if key.startswith("word-")}
    practice = json.loads((ROOT / "assets/audio/practice-clips.json").read_text(encoding="utf-8"))
    if missing := needed_practice.keys() - practice.keys():
        raise ValueError(f"Regenerate practice audio for {sorted(missing)}")
    clips.update({key: practice[key] for key in needed_practice})
    needed = set()
    for day in data["days"]:
        if day.get("book"):
            for read in [day["read"], *(page[0] for page in day.get("extraPages", []))]:
                words = re.findall(r"[^\W\d_]+(?:'[^\W\d_]+)*", read.lower().replace("’", "'"))
                needed.update("word-" + word for word in words)
    if needed - clips.keys():
        raise ValueError(f"Missing pronunciation clips: {sorted(needed - clips.keys())}")
    for key, encoded_clip in clips.items():
        raw = base64.b64decode(encoded_clip, validate=True)
        if len(raw) < 512 or not (raw.startswith(b"ID3") or raw[:2] in (b"\xff\xf3", b"\xff\xfb")):
            raise ValueError(f"Invalid audio data: {key}")
    book_titles = {day["book"] for day in data["days"] if day.get("book")}
    if book_titles != set(data["bookIllustrations"]):
        raise ValueError("Each reader needs a cover picture")
    sheets = {"books": {int(value.removeprefix("books/")) for value in data["bookIllustrations"].values()}}
    sheets["post-items"] = {0, 1}
    page_counts = Counter()
    for day in data["days"]:
        if day.get("book"):
            title = day["book"]
            if day["page"] != page_counts[title] + 1:
                raise ValueError(f"{title}: expected consecutive pages")
            page_counts[title] += 1 + len(day.get("extraPages", []))
    story_art = data["storyIllustrations"]
    if dict(page_counts) != {title: len(art) for title, art in story_art.items()}:
        raise ValueError("Each story page needs its own illustration")
    story_tiles = [ref for art in story_art.values() for ref in art]
    if len(set(story_tiles)) != len(story_tiles):
        raise ValueError("Each story page must use a different tile")
    story_sizes = {"stories": (480, 200), "stories-square": (400, 400)}
    sizes = {**story_sizes, "play1": (313.5, 313.5), "play2": (313.5, 313.5)}
    for ref in story_tiles:
        sheet, tile = ref.split("/")
        if sheet not in story_sizes:
            raise ValueError(f"Unknown story sheet: {sheet}")
        sheets.setdefault(sheet, set()).add(int(tile))
    references = {example["art"] for entry in data["phonics"].values() for example in entry["examples"]}
    references.update(value[0] for value in data["illustrations"].values())
    for reference in references:
        if "/" in reference:
            sheet, tile = reference.split("/")
            sheets.setdefault(sheet, set()).add(int(tile))
    embedded = []
    for sheet, tiles in sorted(sheets.items()):
        if tiles != set(range(max(tiles) + 1)):
            raise ValueError(f"Check picture indices in {sheet}")
        raw = (ROOT / "assets/examples" / f"{sheet}.webp").read_bytes()
        if raw[:4] != b"RIFF" or raw[8:12] != b"WEBP":
            raise ValueError(f"Invalid WebP sheet: {sheet}")
        rows = (len(tiles) + 3) // 4
        encoded = base64.b64encode(raw).decode("ascii")
        dimensions = ""
        if sheet in sizes:
            tile_width, tile_height = sizes[sheet]
            dimensions = f' data-tile-width="{tile_width}" data-tile-height="{tile_height}"'
        embedded.append(f'<script type="application/octet-stream" id="art-{sheet}" data-rows="{rows}"{dimensions}>{encoded}</script>')

    def encode(value):
        return json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")

    media, atlas = pack_media(data, clips, sheets, sizes)
    template = template.replace("__DATA__", encode(data))
    offline = template.replace("__AUDIO_BANK__", encode(clips)).replace("__EMBEDDED_PICTURES__", "".join(embedded))
    offline = offline.replace("<!--__LOCAL__-->", "").replace("<!--__MEDIA__-->", "")
    # The local copy works without HTTP, including file:// on a double click.
    redirect = """<script>if(location.protocol==="file:")location.replace("offline.html"+location.hash)</script>"""
    loader = (ROOT / "src/media.js").read_text(encoding="utf-8")
    manifest = f'<script id="media-index" type="application/json">{encode(media)}</script>'
    web = template.replace("<!--__LOCAL__-->", redirect).replace("<!--__MEDIA__-->", manifest + f"<script>{loader}</script>")
    web = web.replace(atlas, "").replace("__EMBEDDED_PICTURES__", "")
    web = web.replace('<script id="lesson-audio-data" type="application/json">__AUDIO_BANK__</script>', "")
    if len(compress(web.encode("utf-8"))) > 195_000:
        raise ValueError("Course HTML too large, check for inline media")
    for name, contents in (("offline.html", offline), ("index.html", web)):
        target = ROOT / name
        target.write_text(contents, encoding="utf-8")
        print(f"{name} — {len(data['days'])} lessons, {len(contents.encode()):,} bytes "
              f"({len(compress(contents.encode())):,} gzipped)")

if __name__ == "__main__":
    main()

