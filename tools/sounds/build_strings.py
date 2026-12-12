"""Builds public/sounds/v1/strings/ from the VS Chamber Orchestra 2 Community Edition (CC0).

Usage: python3 tools/sounds/build_strings.py <path to a VSCO-2-CE checkout> <output dir>

Needs numpy and ffmpeg (with libmp3lame). VSCO-2-CE names its section samples an octave below the
sounding pitch (cello "C1" sounds C2), so the table below gives the file and the sounding note.
Each recording is: mixed to mono, started where the bow's attack reaches half of the sustained
level (the section attacks are slow, and counterpoint needs notes on time), cut to 5.2 s, given a
seamless loop (1.5 s to 5.0 s, an equal-power crossfade into the loop end), brought to a common
sustained loudness, and encoded at 80 kbit/s.
"""

import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 44100
LOOP = (1.5, 5.0)
LENGTH = 5.2
XFADE = 0.6
TARGET_RMS = 0.15

# sounding note -> file in the VSCO-2-CE tree
SAMPLES = {
    "C2": "Strings/Cello Section/susvib/susvib_C1_v3_1.wav",
    "E2": "Strings/Cello Section/susvib/susvib_E1_v3_1.wav",
    "G2": "Strings/Cello Section/susvib/susvib_G1_v3_1.wav",
    "B2": "Strings/Cello Section/susvib/susvib_B1_v3_1.wav",
    "D3": "Strings/Cello Section/susvib/susvib_D2_v3_1.wav",
    "F3": "Strings/Cello Section/susvib/susvib_F2_v3_1.wav",
    "A3": "Strings/Cello Section/susvib/susvib_A2_v3_1.wav",
    "C4": "Strings/Cello Section/susvib/susvib_C3_v3_1.wav",
    "D4": "Strings/Viola Section/susvib/ViolaEns_susvib_D3_v2_1.wav",
    "F4": "Strings/Viola Section/susvib/ViolaEns_susvib_F3_v2_1.wav",
    "A4": "Strings/Viola Section/susvib/ViolaEns_susvib_A3_v2_1.wav",
    "C5": "Strings/Violin Section/susVib/VlnEns_susVib_C4_v2.wav",
    "E5": "Strings/Violin Section/susVib/VlnEns_susVib_E4_v2.wav",
    "G5": "Strings/Violin Section/susVib/VlnEns_susVib_G4_v2.wav",
    "B5": "Strings/Violin Section/susVib/VlnEns_susVib_B4_v2.wav",
    "D6": "Strings/Violin Section/susVib/VlnEns_susVib_D5_v2.wav",
}


def load(path: Path) -> np.ndarray:
    raw = subprocess.run(
        ["ffmpeg", "-v", "quiet", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def envelope(x: np.ndarray, w: float = 0.02) -> np.ndarray:
    k = int(w * SR)
    return np.sqrt(np.convolve(x**2, np.ones(k) / k, "same"))


def build(x: np.ndarray) -> np.ndarray:
    env = envelope(x)
    sustain = np.median(env[SR : 3 * SR])
    start = max(0, int(np.argmax(env > 0.5 * sustain)) - int(0.01 * SR))
    y = x[start : start + int(LENGTH * SR)].copy()
    s, e, n = int(LOOP[0] * SR), int(LOOP[1] * SR), int(XFADE * SR)
    length = e - s
    # equal-power crossfade: just before the loop end the sound turns into the stretch just before
    # the loop start, so the jump back is seamless; past the end it stays equal to it (a decoder's
    # few milliseconds of offset then still land on matching sound)
    guard = int(0.05 * SR)
    a = np.zeros(len(y))
    a[e - guard - n : e - guard] = np.sin(np.linspace(0, np.pi / 2, n))
    a[e - guard :] = 1.0
    shifted = np.zeros(len(y))
    shifted[length:] = y[: len(y) - length]
    y = np.cos(a * np.pi / 2) * y + np.sin(a * np.pi / 2) * shifted
    y *= TARGET_RMS / np.median(envelope(y)[SR : 3 * SR])
    fade_in, fade_out = int(0.005 * SR), int(0.15 * SR)
    y[:fade_in] *= np.linspace(0, 1, fade_in)
    y[-fade_out:] *= np.linspace(1, 0, fade_out)
    peak = np.abs(y).max()
    if peak > 0.98:
        y *= 0.98 / peak
    return y.astype(np.float32)


def main() -> None:
    src, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    for note, rel in SAMPLES.items():
        y = build(load(src / rel))
        subprocess.run(
            ["ffmpeg", "-v", "quiet", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
             "-c:a", "libmp3lame", "-b:a", "80k", str(out / f"{note}.mp3")],
            input=y.tobytes(),
            check=True,
        )
        print(note, rel)


if __name__ == "__main__":
    main()
