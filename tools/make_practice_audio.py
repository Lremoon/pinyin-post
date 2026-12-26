"""Rebuild the offline MP3 bank, keeping human readings separate from spoken cues.

python tools/make_practice_audio.py /path/to/audio-cmn /path/to/vits-melo-tts-zh_en
python tools/make_practice_audio.py --vowels /path/to/vowel-sources
python tools/make_practice_audio.py --syllables /path/to/tone-perfect
python tools/make_practice_audio.py --story-syllables /path/to/tone-perfect
Inputs, credits and licenses are documented in README.md.
"""
import argparse
import base64
import io
import json
from pathlib import Path

import numpy as np
import soundfile as sf

from build import course_data
from practice import compile_practice, ROOT, bare, tones


PRACTICE_AUDIO = ROOT / "assets/audio/practice-clips.json"
STORY_AUDIO = ROOT / "assets/audio/story-syllables.json"
# Only the extra single-character readings. Other story words can be compounds
# with just one written tone mark (e.g. màozi), or share a practice recording.
STORY_SYLLABLES = """
    bǐng chá chàng chuán dǐng dōu dǒu dòu fàng fēi gài gěi guō hái hé huán
    jiù kào kuān lái liǎng māo méi páng qiáng qiāo qù shàn shàng shéi shèng shǒu
    tài tiǎn tiáo wài xià xiāng xiàng xìn xióng yáo yào yǒu zài zhè zhòng zhuō
""".split()

# Osaka University's isolated, sustained examples. Times include the original
# onset and release. Tone Perfect supplies actual readings for tones 2–4.
DEMOS = {
    "a": ("m-y01", 1.17, 2.21), "o": ("m-y11", 2.45, 3.39),
    "e": ("m-y06", 1.85, 2.96), "i": ("m-y14", 1.97, 3.07),
    "u": ("m-y24", 1.76, 2.97), "ü": ("m-y33", 1.37, 2.54),
    "ōu": ("m-y12", 1.18, 2.17),
}
WHOLE = {"i": "yi", "u": "wu", "ü": "yu"}
# Keep light tones and each two-syllable word in their original context.
WORDS = {"māma": "妈妈", "bàba": "爸爸", "máobǐ": "毛笔", "me": "什么",
         "yīnyuè": "音乐", "yǔyī": "雨衣", "húdié": "蝴蝶", "húli": "狐狸"}

# Prefer the same reader within a set. Some takes start on the vowel, with
# little or none of the expected aspiration or frication left in the file.
READERS = {
    "pā": "FV3", "pō": "FV3", "pò": "FV3",
    "fā": "FV3", "fà": "FV2", "fān": "FV2", "fán": "FV2", "fàn": "FV2",
    "gā": "FV3", "gè": "FV2", "guā": "FV3", "kē": "FV2", "kuā": "FV3",
    "hā": "FV3", "huā": "FV2", "huài": "FV3", "huí": "FV3", "huì": "FV2",
    "jī": "FV3", "jiào": "FV2", "jiē": "FV3", "jiè": "FV3",
    "jīn": "FV3", "jìn": "FV3", "jīng": "FV3", "qīng": "FV3",
    "xīn": "FV3", "xīng": "FV3", "yīn": "FV3", "yín": "FV3", "yìn": "FV3",
    "zhī": "FV3", "zhì": "FV3", "shěn": "FV2", "cā": "FV3",
    # Story-only syllables
    "bǐng": "FV2", "dōu": "FV2", "dǒu": "FV2", "dòu": "FV2", "fàng": "FV2",
    "guō": "FV2", "huán": "FV3", "jiù": "FV2", "kuān": "FV3", "shèng": "FV3",
    "xìn": "FV3", "zài": "FV2", "zhè": "FV2", "zhòng": "FV2", "zhuō": "FV3",
}


def syllable_file(text):
    base = bare(text)
    # Reject missing, repeated or misplaced tone marks instead of assuming ā.
    number = tones(base).index(text) + 1
    return f"{base.replace('ü', 'v')}{number}_{READERS.get(text, 'FV1')}_MP3.mp3"


def human_sample(path, start=0, end=None):
    wave, rate = sf.read(path, always_2d=True)
    wave = wave[round(start * rate):round(end * rate) if end else None].mean(axis=1)
    if rate != 44100 or len(wave) < .24 * rate or np.max(abs(wave)) < .05:
        raise ValueError(f"Check recording {path}")
    # Keep pitch, duration and formants intact. Smooth only the edit boundaries
    # and bring the two recording sessions to a similar listening level.
    ramp = np.linspace(0, 1, round(.005 * rate))
    wave[:len(ramp)] *= ramp
    wave[-len(ramp):] *= ramp[::-1]
    frames = wave[:len(wave)//441 * 441].reshape(-1, 441)
    powers = (frames**2).mean(axis=1)
    rms = np.sqrt(powers[powers > powers.max() * .01].mean())
    wave *= min(.83 / abs(wave).max(), .21 / rms)
    if not end:
        wave = np.pad(wave, (round(.08 * rate), round(.12 * rate)))
    out = io.BytesIO()
    sf.write(out, wave, rate, format="MP3", compression_level=.65)
    return out.getvalue()


def vowel_bank(directory, old):
    def source(key, filename, *times):
        if directory:
            return human_sample(directory / filename, *times)
        if "py-" + key not in old:
            raise ValueError("Supply --vowels for the initial vowel recordings")
        return base64.b64decode(old["py-" + key], validate=True)

    result = {}
    for base, (file, start, end) in DEMOS.items():
        result[base] = source(base, file + ".wav", start, end)
        if base == "ōu":
            continue
        for n, form in enumerate(tones(base), 1):
            syllable = WHOLE.get(base, base)
            result[form] = result[base] if n == 1 else source(form, f"{syllable}{n}_MV3_MP3.mp3")
            if base in WHOLE:
                result[tones(syllable)[n-1]] = result[form]
    return result


def speaker(directory):
    import sherpa_onnx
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
    import sherpa_onnx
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


def write_bank(path, clips):
    path.write_text(json.dumps(clips, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(len(clips), "clips", path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("recordings", type=Path, nargs="?")
    parser.add_argument("model", type=Path, nargs="?")
    parser.add_argument("--vowels", type=Path, help="Refresh the single vowels and ōu from licensed recordings")
    parser.add_argument("--syllables", type=Path, help="Refresh individual syllables from Tone Perfect")
    parser.add_argument("--story-syllables", type=Path, help="Build only the extra single syllables for the readers")
    parser.add_argument("--output", type=Path, help="Override the selected bank's output path")
    parser.add_argument("--refresh-prompts", action="store_true", help="Resynthesize existing cues and questions")
    parser.add_argument("--reuse", action="store_true", help="Keep existing questions keyed by text")
    parser.add_argument("--asr", type=Path, help="Optional Paraformer model for spoken prompts")
    args = parser.parse_args()
    if args.story_syllables:
        if args.recordings or args.model or args.vowels or args.syllables or args.refresh_prompts or args.asr or args.reuse:
            parser.error("Use --story-syllables separately from the practice bank options")
        clips = {"word-" + text: base64.b64encode(human_sample(args.story_syllables / syllable_file(text))).decode()
                 for text in STORY_SYLLABLES}
        write_bank(args.output or STORY_AUDIO, clips)
        return
    clips = {}
    if bool(args.recordings) != bool(args.model) or not (args.recordings or args.vowels or args.syllables):
        parser.error("Supply both recording and model directories, or --vowels and/or --syllables")
    if args.refresh_prompts and not args.model:
        parser.error("--refresh-prompts requires the recording and model directories")
    args.output = args.output or PRACTICE_AUDIO
    existing = args.output if args.output.exists() else PRACTICE_AUDIO
    saved = json.loads(existing.read_text(encoding="utf-8")) if existing.exists() else {}
    vowels = vowel_bank(args.vowels, saved)
    old = saved if args.reuse else {}
    tts = None
    score = prompt_scorer(args.asr) if args.asr else None
    for key, text in compile_practice(course_data()).items():
        if key.startswith("py-") and text in vowels:
            raw = vowels[text]
        elif key.startswith("py-") and text not in WORDS:
            if args.syllables:
                raw = human_sample(args.syllables / syllable_file(text))
            elif key in saved:
                raw = base64.b64decode(saved[key], validate=True)
            else:
                raise ValueError(f"Supply --syllables for {text}")
        # The original 毛笔 recording ends mid-syllable. Preserve the reviewed
        # replacement, and refresh existing speech prompts only on request.
        elif (not args.recordings or key == "py-máobǐ" or
              (key in saved and key.startswith(("cue-", "ask-")) and not args.refresh_prompts)):
            raw = base64.b64decode(saved[key], validate=True)
        elif key.startswith("py-"):
            raw = (args.recordings / "64k/hsk" / f"cmn-{WORDS[text]}.mp3").read_bytes()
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
    write_bank(args.output, clips)


if __name__ == "__main__":
    main()
