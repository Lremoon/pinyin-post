"""Build the offline course with the Python 3 standard library."""
from pathlib import Path
import json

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
    template = (ROOT / "src/template.html").read_text(encoding="utf-8")
    for token, name in (("/*__STYLE__*/", "style.css"), ("/*__HAND__*/", "handwriting.js"), ("/*__SCENES__*/", "scenes.js"), ("/*__MOUTH__*/", "mouth.js"), ("/*__LETTER__*/", "envelope.js"), ("/*__DESK__*/", "envelope.css"), ("/*__APP__*/", "app.js")):
        template = template.replace(token, (ROOT / "src" / name).read_text(encoding="utf-8"))
    encoded = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    template = template.replace("__DATA__", encoded)
    target = ROOT / "index.html"
    target.write_text(template, encoding="utf-8")
    print(f"{target} — {len(data['days'])} lessons, {len(data['weeks'])} weeks")

if __name__ == "__main__":
    main()

