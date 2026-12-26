"""Screen the classroom syllable MP3s for tone and onset errors.

Run with numpy, soundfile and praat-parselmouth. The limits here describe the
selected Tone Perfect female takes. They are review flags for this recording
set, not a pronunciation test for children, connected speech or other voices.
"""
import base64
import io
import json

import numpy as np
import parselmouth
import soundfile as sf

from build import course_data
from make_practice_audio import WORDS, vowel_bank
from practice import ROOT, bare, compile_practice, tones


def measure(raw):
    wave, rate = sf.read(io.BytesIO(raw))
    if rate != 44100 or wave.ndim != 1 or np.max(abs(wave)) >= 1:
        raise ValueError("check sample rate, channels or clipping")
    pitch = parselmouth.Sound(wave, sampling_frequency=rate).to_pitch_ac(
        time_step=.005, pitch_floor=110, pitch_ceiling=395)
    times = pitch.xs()
    hz = pitch.selected_array["frequency"]
    strength = pitch.selected_array["strength"]
    frames = wave[:len(wave)//441*441].reshape(-1, 441)
    rms = np.sqrt((frames**2).mean(axis=1))
    energy = np.interp(times, np.arange(len(rms))*.01 + .005, rms)
    voiced = (hz > 0) & (strength > .66) & (energy > .11*rms.max())
    # Ignore isolated pitch estimates in the initial burst of air. Look for
    # at least five voiced frames within 30 ms before measuring the onset.
    stable = np.flatnonzero(np.convolve(voiced.astype(float), np.ones(6), "valid") >= 5)
    if not len(stable) or voiced.sum() < 36:
        raise ValueError("insufficient sustained voicing")
    start = np.flatnonzero(rms > .027*rms.max())[0]*.01
    delay_ms = round(1000*(times[stable[0]]-start))
    contour = np.array([np.median(part) for part in np.array_split(hz[voiced], 10)])
    return delay_ms, contour


def check(text, delay, f):
    # Ignore unstable releases at the very end of a falling tone.
    tone = tones(bare(text)).index(text) + 1
    low, tail = min(f[2:7]), np.median(f[-2:])
    matches = {
        1: np.ptp(f[1:-1]) < 30 and abs(tail-f[1]) < 30,
        2: tail-low > 40 and tail-f[1] > 32,
        3: max(f[:3])-low > 10 and tail-low > 20 and low < 198,
        4: max(f[:5])-np.median(f[7:]) > 60,
    }
    if not matches[tone]:
        raise ValueError(f"check tone {tone} against {f.round().astype(int)} Hz")
    if text.startswith(("p", "t", "k")) and delay < 80:
        raise ValueError(f"check aspiration ({delay} ms)")
    if text.startswith(("b", "d")) and delay > 60:
        raise ValueError(f"unexpectedly long onset ({delay} ms)")


def main():
    bank = json.loads((ROOT / "assets/audio/practice-clips.json").read_text(encoding="utf-8"))
    vowels = vowel_bank(None, bank)
    issues, samples = [], {}
    for key, text in compile_practice(course_data()).items():
        if not key.startswith("py-") or text in vowels or text in WORDS:
            continue
        raw = base64.b64decode(bank[key], validate=True)
        if raw in samples:
            issues.append(f"{text} duplicates {samples[raw]}")
        samples[raw] = text
        try:
            delay, contour = measure(raw)
            check(text, delay, contour)
        except ValueError as exc:
            issues.append(f"{text}: {exc}")
    if issues:
        raise SystemExit("\n".join(issues))
    print(f"{len(samples)} distinct syllable recordings passed tone and onset screening")


if __name__ == "__main__":
    main()
