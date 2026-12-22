"""Compile the small, hand-picked practice sets used by the envelope and audio builder."""
from pathlib import Path
import json
import re
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
MARKS = "\u0304\u0301\u030c\u0300"
WHOLE = "zi ci si zhi chi shi ri yi wu yu ye yue yuan yin yun ying".split()
UNITS = [
    (1, "a o e"), (8, "i u ü"), (15, "b p m f"), (22, "d t n l"),
    (29, "g k h"), (36, "j q x"), (43, "z c s"), (47, "zh ch sh r"),
    (53, "y w"), (57, "ai ei ui"), (60, "ao ou iu"), (64, "ie üe er"),
    (71, "an en in un ün"), (78, "ang eng ing ong")
]


def bare(text):
    return unicodedata.normalize("NFC", "".join(
        c for c in unicodedata.normalize("NFD", text) if c not in MARKS))


def tones(base):
    pos = next((base.index(v) for v in ("a", "e", "ou") if v in base), None)
    if pos is None:
        pos = max(i for i, c in enumerate(base) if c in "iouü")
    return [unicodedata.normalize("NFC", base[:pos+1] + mark + base[pos+1:]) for mark in MARKS]


def combine(spec):
    parts = spec.split("-")
    if len(parts) not in (2, 3) or any(not part for part in parts):
        raise ValueError(spec)
    sound = "".join(parts)
    if parts[0] in ("j", "q", "x"):
        if bare(parts[1]).startswith("u"):
            raise ValueError(f"Use ü as the input in {spec}")
        sound = unicodedata.normalize("NFC", unicodedata.normalize("NFD", sound).replace("\u0308", ""))
    if bare(sound) in WHOLE or bare(sound) in ("be", "bü", "pe", "pü", "mü", "fe", "fi", "fü"):
        raise ValueError(f"Not a blend: {spec}")
    return {"parts": parts, "sound": sound}


def compile_practice(data):
    spec = json.loads((ROOT / "data/practice.json").read_text(encoding="utf-8"))
    illustrations = {ex["py"]: [ex["art"], ex["caption"]]
                     for card in data["phonics"].values() for ex in card["examples"]}
    illustrations.update(spec["illustrations"])
    data["illustrations"] = illustrations
    data["units"] = UNITS
    cues = {"cue-" + key: value for key, value in spec["prompts"].items()}
    sounds = set(illustrations) | {"ōu"} | {form for vowel in "aoeiuü" for form in tones(vowel)}
    for row in data["days"]:
        number = row["day"]
        practice = spec["lessons"].get(str(number), {})
        if keys := row.get("envelopeReview"):
            row["reviewSamples"] = [
                key if key in ("a", "o", "e", "i", "u", "ü") else
                "ōu" if key == "ou" else data["phonics"][key]["examples"][0]["py"]
                for key in keys]
            sounds.update(row["reviewSamples"])
        if "challenge" in practice:
            row["challenge"] = practice["challenge"]
        if "challenge" in row:
            question, *options = row["challenge"]
            if not question or len(set(options)) != len(options) or len(options) < 2:
                raise ValueError(f"Day {number}: invalid reading check")
            cues["ask-" + question] = question
        if 2 <= number <= 84 and not practice:
            raise ValueError(f"Day {number}: no independent activity")
        if number >= 85 and not row.get("challenge"):
            raise ValueError(f"Day {number}: missing comprehension question")
        for kind in ("listen", "pictures", "tones", "transfer"):
            if kind in practice:
                items = practice[kind].split()
                if len(set(items)) != len(items) or len(items) < 2:
                    raise ValueError(f"Day {number}: invalid {kind} choices")
                if kind == "transfer":
                    contours = {tuple(mark for mark in unicodedata.normalize("NFD", py)
                                      if mark in MARKS) for py in items}
                    if not practice.get("listen") or len(contours) != 1:
                        raise ValueError(f"Day {number}: the replay must hold tone constant")
                if kind == "pictures" and len({illustrations[key][0] for key in items}) != len(items):
                    raise ValueError(f"Day {number}: repeated picture")
                if kind == "tones":
                    row["toneRows"] = {base: tones(base) for base in items}
                    for forms in row["toneRows"].values():
                        sounds.update(forms)
                else:
                    row[kind] = items
                    sounds.update(items)
        if "join" in practice:
            row["blends"] = [combine(spec) for spec in practice["join"].split()]
            sounds.update(item["sound"] for item in row["blends"])
        if "flip" in practice:
            row["flips"] = [pair.split(":") for pair in practice["flip"].split()]
            for front, back in row["flips"]:
                if bare(back) not in ("yi", "wu", "yu") or front.translate(str.maketrans("üǖǘǚǜ", "uūúǔù")) != back[1:]:
                    raise ValueError(f"Day {number}: mismatched flip")
                sounds.update((front, back))
        if number <= 14:
            visible = [row["read"], row["focus"], row["trace"], *row["choices"], *row.get("listen", [])]
            if re.search(r"[yw]", " ".join(visible).lower()):
                raise ValueError(f"Day {number}: premature y/w spelling")
    expected = [key for _, group in UNITS for key in group.split()]
    seen = []
    for row in data["days"][:84]:
        if row.get("envelopeReview") or row.get("envelopeSound"):
            continue
        for key in row.get("envelopeTargets", [row["envelopeKey"]]):
            if key not in seen:
                seen.append(key)
    if [key for key in seen if key not in WHOLE] != expected or set(WHOLE) - set(seen):
        raise ValueError(f"Check the textbook sequence and whole syllables: {seen}")
    for start, group in UNITS:
        if data["days"][start-1]["envelopeKey"] != group.split()[0]:
            raise ValueError(f"Unit mismatch on day {start}")
    return {**cues, **{"py-" + sound: sound for sound in sorted(sounds)}}
