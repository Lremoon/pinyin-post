"""Pack media in reading order. A normal lesson uses a few short HTTP ranges.

Each ZIP entry is stored without deflate. Its byte offset and size in the HTML
let the browser read just that WebP or MP3, without a ZIP reader or a server.
"""
from collections import defaultdict
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo
import base64
import json
import re
import subprocess

from practice import ROOT, bare, tones

DEST = ROOT / "assets/media"
TILER = ROOT / "tools/web_tiles.cjs"
VOWELS = set("aoeiuü")


def picture_sources(sheets, dimensions):
    """Use the actual viewports of the offline atlases, including the inset panels."""
    scenes = (ROOT / "src/scenes.js").read_text(encoding="utf-8")
    encoded = re.search(r'const atlasBase64 = "([^"]+)";', scenes)[1]
    cards = json.loads(re.search(r"const cards = (\[.*?\n  \]);", scenes, re.S)[1])
    sizes = json.loads(re.search(r"const panelSizes = (\[.*?\]);", scenes)[1])
    aliases = dict(re.findall(r'(\w+):"([\w-]+)"', scenes.split("const teachingKeys = {")[1].split("};")[0]))
    panels = {}
    for n, ((name, _, _), (w, h)) in enumerate(zip(cards, sizes, strict=True)):
        panels["art-" + name] = (384*(n % 10)+(384-w)//2, 256*(n//10)+(256-h)//2, w, h)
    sources = {"scenes": (base64.b64decode(encoded), panels)}
    for sheet, indices in sheets.items():
        w, h = dimensions.get(sheet, (320, 240))
        rectangles = {}
        for i in sorted(indices):
            x, y = i % 4, i//4
            left, top = round(w*x), round(h*y)
            rectangles[f"art-{sheet}/{i}"] = (left, top, round(w*(x+1))-left, round(h*(y+1))-top)
        sources[sheet] = ((ROOT / "assets/examples" / f"{sheet}.webp").read_bytes(), rectangles)
    return sources, aliases, encoded


def packaged_tiles(sources):
    """An unchanged viewport can be copied from the checked-in WebP entries."""
    tiles = {}
    existing = {}
    for path in sorted(DEST.glob("*.zip")):
        with ZipFile(path) as archive:
            for info in archive.infolist():
                if info.filename.endswith(".webp"):
                    existing[info.comment] = archive.read(info)
    with TemporaryDirectory() as tmp:
        jobs, pending = [], {}
        for sheet, (raw, rectangles) in sources.items():
            stamp = sha256(raw + TILER.read_bytes()).hexdigest()
            todo = []
            for key, rect in rectangles.items():
                signature = sha256(f"{stamp}/{rect}".encode()).hexdigest().encode()
                if signature in existing:
                    tiles[key] = (existing[signature], signature)
                else:
                    number = str(len(pending))
                    todo.append([number, *rect])
                    pending[number] = (key, signature)
            if todo:
                original = Path(tmp) / (sheet + ".webp")
                original.write_bytes(raw)
                jobs.append({"source": str(original), "output": tmp, "tiles": todo})
        if jobs:
            subprocess.run(["node", str(TILER)], input=json.dumps(jobs), text=True, check=True)
            for number, (key, signature) in pending.items():
                raw = (Path(tmp) / (number + ".webp")).read_bytes()
                if raw[:4] != b"RIFF" or raw[8:12] != b"WEBP":
                    raise ValueError(key)
                tiles[key] = (raw, signature)
    return tiles


def lesson_items(data, day, aliases):
    """Match the cards in envelope.js, including optional retries and all choices."""
    items = {}

    def add(*ids):
        items.update(dict.fromkeys(ids))

    def say(*sounds):
        add(*("py-" + text for text in sounds))

    def show(*sounds):
        for sound in sounds:
            if sound in data["illustrations"]:
                add("art-" + data["illustrations"][sound][0])

    n = day["day"]
    if day.get("book"):
        book = day["book"]
        if n % 7:
            add("art-" + data["bookIllustrations"][book])
        add("cue-story")
        for i, text in enumerate([day["read"], *(p[0] for p in day.get("extraPages", []))]):
            add("art-" + data["storyIllustrations"][book][day["page"] - 1 + i])
            add(*("word-" + word for word in re.findall(r"[^\W\d_]+(?:'[^\W\d_]+)*", text.lower().replace("’", "'"))))
    else:
        if day.get("warm"):
            add("cue-listen")
            say(*day["warm"])
        if day.get("envelopeReview"):
            for key in day["envelopeReview"]:
                sample = key if key in VOWELS else data["phonics"][key]["examples"][0]["py"]
                if bare(sample) == key:
                    say(sample)
            if n == 4:
                add("cue-match")
        elif not day.get("envelopeSound"):
            keys = day.get("envelopeTargets", [day["envelopeKey"]])
            for key in keys:
                if key in VOWELS:
                    say(key, *tones(key))
                add("art-" + aliases[key], "cue-mouth")
                if not day.get("toneRows"):
                    for example in data["phonics"][key]["examples"]:
                        say(example["py"])
                        add("art-" + example["art"])
            add("cue-tone")
            if len(keys) > 1 and not day.get("flips"):
                sound = next((p for p in day.get("listen", []) if bare(p) == keys[1]),
                             data["phonics"][keys[1]]["examples"][0]["py"])
                say(sound)
                show(sound)
        if day.get("flips"):
            add("cue-flip")
            for front, back in day["flips"]:
                say(front, back)
                show(back)
        if day.get("blends"):
            add("cue-choose")
            for row in day["blends"]:
                say(row["sound"])
                show(row["sound"])
                if row["sound"] == "me":
                    add("cue-light")
        for row in day.get("toneRows", {}).values():
            say(*row)
        if day.get("listen"):
            add("cue-listen")
            say(*day["listen"], *day.get("transfer", []))
        if n in (1, 2, 5):
            say({1: "ā", 2: "ō", 5: "á"}[n])
        if day.get("pictures"):
            add("cue-pictures")
            say(*day["pictures"])
            show(*day["pictures"])
        if n == 28:
            add("art-post-items/0", "art-post-items/1", "cue-send", "cue-sendCard", "cue-sendCheck")
        add("cue-read")
    if day.get("challenge"):
        add("cue-question", "ask-" + day["challenge"][0])
    add("cue-success", "cue-again", "cue-mark")
    return list(items)


def pack_media(data, clips, sheets, dimensions):
    sources, aliases, encoded = picture_sources(sheets, dimensions)
    pictures = packaged_tiles(sources)
    assets = {key: (base64.b64decode(value), b"") for key, value in clips.items()}
    assets.update(pictures)
    plans = [lesson_items(data, day, aliases) for day in data["days"]]
    for day, plan in enumerate(plans, 1):
        if missing := set(plan) - assets.keys():
            raise ValueError(f"Day {day} missing media: {missing}")

    # Keep shared prompts, reader covers and each lesson's first use together.
    # No duplicate recording is required when a sound appears in a later review.
    batches = defaultdict(list)
    assigned = set()

    def place(batch, keys):
        for key in keys:
            if key not in assigned:
                batches[batch].append(key)
                assigned.add(key)

    place(0, ["cue-listen", "cue-success", "cue-again", "cue-mark", "cue-read", "cue-mouth", "cue-tone",
              "cue-choose", "cue-pictures", "cue-question", "cue-story", "cue-match", "cue-flip",
              "cue-light", "cue-send", "cue-sendCard", "cue-sendCheck"])
    covers = ["art-" + ref for ref in data["bookIllustrations"].values()]
    place(6, covers)
    for i, plan in enumerate(plans):
        place(i//14, plan)
    # Keep the remaining dictionary samples available for direct lookup.
    place(7, sorted(assets.keys() - assigned))

    files, entries = [], {}
    DEST.mkdir(exist_ok=True)
    for batch, keys in sorted(batches.items()):
        output = BytesIO()
        with ZipFile(output, "w") as archive:
            for key in keys:
                raw, signature = assets[key]
                ext = ".webp" if key in pictures else ".mp3"
                info = ZipInfo(key + ext)
                info.comment = signature
                archive.writestr(info, raw)
                entries[key] = [batch, output.tell()-len(raw), len(raw), info.CRC]
        raw = output.getvalue()
        name = f"{batch*14+1:02d}-{batch*14+14:02d}.zip"
        path = DEST / name
        if not path.exists() or path.read_bytes() != raw:
            path.write_bytes(raw)
        files.append([name, sha256(raw).hexdigest()[:16], len(raw)])
    return {"files": files, "days": plans, "entries": entries}, encoded
