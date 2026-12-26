"""Build the fast website and the self-contained, downloadable edition."""
from pathlib import Path
from collections import Counter
import base64
import json
import re
from gzip import compress
from practice import bare, compile_practice, tones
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

def check_reading(key, entry):
    """Check the recording script against the printed tones, allowing connected speech."""
    spoken = [s for s in entry["pinyin"].split() if s not in ",.!?"]
    if len(spoken) != len(re.findall(r"[\u4e00-\u9fff]", entry["text"])):
        raise ValueError(f"{key}: expected one syllable per character")
    if key.startswith(("ask-", "cue-")):
        return
    printed = entry.get("printed", key.split("-", 1)[1])
    line = "".join(c for c in printed.lower() if c.isalpha())
    if bare(line) != bare("".join(spoken)) or spoken[:len(entry.get("prefix", []))] != entry.get("prefix", []):
        raise ValueError(f"{key}: printed syllables differ from recording script")
    syllables = []
    for sound in spoken:
        syllables.append(line[:len(sound)])
        line = line[len(sound):]
    for i, (written, sound) in enumerate(zip(syllables, spoken)):
        if written == sound:
            continue
        allowed = set()
        if i + 1 < len(syllables):
            following = syllables[i + 1]
            third, fourth = tones(bare(following))[2:]
            if written == "yī":
                allowed = {"yí" if following == fourth else "yì"}
                if i and syllables[i - 1] == following:
                    allowed.add("yi")
            elif written == "bù" and following == fourth:
                allowed = {"bú"}
            elif written == tones(bare(written))[2] and following == third:
                allowed = {tones(bare(written))[1]}
        if sound not in allowed:
            raise ValueError(f"{key}: check change from {written} to {sound}")


def lesson_audio(data, needed_practice):
    """Bind each printed line to a reviewed take, or to its individual cards."""
    def bank(name):
        return json.loads((ROOT / "assets/audio" / name).read_text(encoding="utf-8"))

    practice = bank("practice-clips.json")
    if missing := needed_practice.keys() - practice.keys():
        raise ValueError(f"Regenerate practice audio for {sorted(missing)}")
    clips = {key: practice[key] for key in needed_practice}
    script = bank("reading-plan.json")
    recorded = bank("lesson-clips.json")
    singles = bank("story-syllables.json")
    for key, entry in script.items():
        check_reading(key, entry)
    if mismatch := recorded.keys() ^ {k for k in script if k.startswith(("read-", "word-"))}:
        raise ValueError(f"Check recordings against the reading script: {sorted(mismatch)}")
    if recorded.keys() & singles.keys():
        raise ValueError("Conflicting reader recordings")
    clips.update(recorded)
    clips.update(singles)
    for key, prompt in needed_practice.items():
        if key.startswith(("cue-", "ask-")) and script[key]["text"] != prompt:
            raise ValueError(f"Recheck the recording for {key}: {prompt}")

    needed = set()
    for day in data["days"]:
        day["readingClips"] = []
        pages = [(day["read"], day.get("spoken") or day["meaning"]), *day.get("extraPages", [])]
        for page, (read, text) in enumerate(pages, 1):
            key = f"read-{day['day']}" + (f"-{page}" if page > 1 else "")
            if key in script:
                entry = script[key]
                if entry["printed"] != read or entry["text"] != text:
                    raise ValueError(f"{key}: printed reading changed, review the audio")
                # A few lines start with separate examples before the joined phrase.
                keys = ["py-" + item for item in entry.get("prefix", [])] + [key]
            elif not day.get("book"):
                keys = ["py-" + item for item in read.lower().split()]
            else:
                raise ValueError(f"{key}: missing page reading")
            day["readingClips"].append(keys)
            needed.update(keys)
            if day.get("book"):
                words = re.findall(r"[^\W\d_]+(?:'[^\W\d_]+)*", read.lower().replace("’", "'"))
                for word in words:
                    # The very same take must play in the lesson and the reader.
                    if "py-" + word in clips:
                        clips["word-" + word] = clips["py-" + word]
                    needed.add("word-" + word)
    if missing := needed - clips.keys():
        raise ValueError(f"Missing pronunciation clips: {sorted(missing)}")
    if unused := (recorded.keys() | singles.keys()) - needed:
        raise ValueError(f"Unused recordings: {sorted(unused)}")
    return clips


def main():
    data = course_data()
    clips = lesson_audio(data, compile_practice(data))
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

