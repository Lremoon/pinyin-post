"""Rebuild the offline MP3 bank, keeping human readings separate from spoken cues.

python tools/make_practice_audio.py /path/to/audio-cmn /path/to/vits-melo-tts-zh_en
The two inputs, credits and licenses are documented in README.md.
"""
import argparse
import base64
import io
import json
from pathlib import Path
import unicodedata

import numpy as np
import sherpa_onnx
import soundfile as sf

from build import course_data
from practice import compile_practice, ROOT, MARKS, bare


def recording(text):
    # The unstressed me is heard in context. Never use a full-tone "me" here.
    words = {"māma": "妈妈", "bàba": "爸爸", "máobǐ": "毛笔", "me": "什么",
             "yīnyuè": "音乐", "yǔyī": "雨衣", "húdié": "蝴蝶", "húli": "狐狸"}
    if text in words:
        return "hsk/cmn-" + words[text] + ".mp3"
    marks = unicodedata.normalize("NFD", text)
    tone = next((n for n, mark in enumerate(MARKS, 1) if mark in marks), 1)
    syllable = bare(text).replace("ü", "v")
    syllable = {"i": "yi", "u": "wu", "v": "yu"}.get(syllable, syllable)
    return f"syllabs/cmn-{syllable}{tone}.mp3"


def speaker(directory):
    vits = sherpa_onnx.OfflineTtsVitsModelConfig(
        model=str(directory / "model.onnx"), tokens=str(directory / "tokens.txt"),
        lexicon=str(directory / "lexicon.txt"), dict_dir=str(directory / "dict"),
        noise_scale=.37, noise_scale_w=.33)
    model = sherpa_onnx.OfflineTtsModelConfig(vits=vits, num_threads=3)
    return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=model))


def cue(tts, text, speed):
    clip = tts.generate(text, sid=0, speed=speed)
    wave = np.asarray(clip.samples)
    if not .001 < abs(wave).max() < 10 or clip.sample_rate != 44100:
        raise ValueError(f"Invalid voice prompt for {text}")
    wave = np.convolve(wave, np.hanning(5) / 2, mode="same")[::2]
    wave *= .87 / abs(wave).max()
    mp3 = io.BytesIO()
    sf.write(mp3, wave, 22050, format="MP3", compression_level=.67)
    return mp3.getvalue()


def prompt_scorer(directory):
    """Screen optional synthetic speech for dropped or confused syllables."""
    from difflib import SequenceMatcher
    import re
    from pypinyin import lazy_pinyin
    reader = sherpa_onnx.OfflineRecognizer.from_paraformer(
        tokens=str(directory / "tokens.txt"), paraformer=str(directory / "model.int8.onnx"),
        num_threads=3)

    def score(text, raw):
        audio, rate = sf.read(io.BytesIO(raw))
        stream = reader.create_stream()
        stream.accept_waveform(rate, np.pad(audio, int(rate*.3)).astype("float32"))
        reader.decode_stream(stream)
        heard = stream.result.text.strip()
        expected = re.sub(r"[，。！？]", "", text)
        ratio = SequenceMatcher(None, lazy_pinyin(expected), lazy_pinyin(heard)).ratio()
        return ratio, heard
    return score


def prompt(tts, text, score, old):
    if score is None:
        return cue(tts, text, .89)
    best = None
    # Synthesis is stochastic. Only retry a line if the transcriber differs.
    for speed in (None, .89, .94, .85, .98, .9, .88):
        if speed is None and not old:
            continue
        raw = old if speed is None else cue(tts, text, speed)
        ratio, heard = score(text, raw)
        if best is None or ratio > best[0]:
            best = (ratio, raw, heard)
        if ratio == 1:
            break
    if best[0] < 1:
        print("Review the cue:", text, "transcribed as", best[2], flush=True)
    return best[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("recordings", type=Path)
    parser.add_argument("model", type=Path)
    parser.add_argument("--output", type=Path, default=ROOT / "assets/audio/practice-clips.json")
    parser.add_argument("--reuse", action="store_true", help="Keep existing questions keyed by text")
    parser.add_argument("--asr", type=Path, help="Optional Paraformer model for spoken prompts")
    args = parser.parse_args()
    clips = {}
    old = json.loads(args.output.read_text()) if args.reuse and args.output.exists() else {}
    tts = None
    score = prompt_scorer(args.asr) if args.asr else None
    for key, text in compile_practice(course_data()).items():
        if key.startswith("py-"):
            raw = (args.recordings / "64k" / recording(text)).read_bytes()
        elif key.startswith("ask-") and key in old and not score:
            raw = base64.b64decode(old[key])
        else:
            tts = tts or speaker(args.model)
            question = base64.b64decode(old[key]) if key.startswith("ask-") and key in old else None
            raw = prompt(tts, text, score, question)
        sample, rate = sf.read(io.BytesIO(raw))
        if len(sample) < .15 * rate or np.mean(sample ** 2) < .0001:
            raise ValueError(f"Short or quiet audio: {text}")
        clips[key] = base64.b64encode(raw).decode()
    args.output.write_text(json.dumps(clips, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(len(clips), "clips", args.output)


if __name__ == "__main__":
    main()
