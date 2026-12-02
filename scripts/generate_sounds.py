"""Synthesizes the game's retro sound effects as small WAV files (no samples, no licensing).

Usage: python scripts/generate_sounds.py   ->   public/sounds/*.wav
"""
import math
import random
import struct
import wave
from pathlib import Path

RATE = 22050
OUT = Path("public/sounds")


def square(freq: float, t: float) -> float:
    return 1.0 if math.sin(2 * math.pi * freq * t) >= 0 else -1.0


def tri(freq: float, t: float) -> float:
    return 2 * abs(2 * ((freq * t) % 1) - 1) - 1


def render(parts: list[tuple[float, float, str, float, float]], noise: float = 0.0) -> list[float]:
    """parts: (start_sec, length_sec, wave, freq, volume). Each part has a quick attack and exponential decay."""
    total = max(start + length for start, length, *_ in parts)
    samples = [0.0] * int(total * RATE)
    rng = random.Random(7)
    for start, length, shape, freq, volume in parts:
        first = int(start * RATE)
        for i in range(int(length * RATE)):
            t = i / RATE
            envelope = min(1.0, t / 0.004) * math.exp(-5.0 * t / length)
            if shape == "square":
                value = square(freq, t)
            elif shape == "tri":
                value = tri(freq, t)
            elif shape == "noise":
                value = rng.uniform(-1, 1)
            else:
                value = math.sin(2 * math.pi * freq * t)
            if first + i < len(samples):
                samples[first + i] += value * envelope * volume
    if noise:
        samples = [s + rng.uniform(-noise, noise) for s in samples]
    return samples


def save(name: str, samples: list[float]) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    peak = max(1.0, max(abs(s) for s in samples))
    with wave.open(str(OUT / f"{name}.wav"), "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(RATE)
        f.writeframes(b"".join(struct.pack("<h", int(s / peak * 0.8 * 32767)) for s in samples))


def note(semitones_from_a4: float) -> float:
    return 440.0 * 2 ** (semitones_from_a4 / 12)


def meow(length: float = 0.55) -> list[float]:
    """A cat's "me-ow": a pitch that glides up then down, with harmonics shaped by a formant that sweeps like a vowel."""
    samples = []
    phase = 0.0
    for i in range(int(length * RATE)):
        t = i / length / RATE  # 0..1 across the sound
        pitch = 420 + 380 * math.sin(math.pi * min(1.0, t * 1.15) ** 0.8) - 120 * t  # up fast, then down
        pitch *= 1 + 0.012 * math.sin(2 * math.pi * 28 * t * length)  # a slight wobble
        phase += 2 * math.pi * pitch / RATE
        formant = 600 + 1500 * math.sin(math.pi * t) ** 1.5  # "eh" -> "ah" -> "ooh"
        value = 0.0
        for k in range(1, 9):
            gain = math.exp(-(((k * pitch - formant) / 700) ** 2)) / k**0.5
            value += gain * math.sin(k * phase)
        envelope = min(1.0, t / 0.08) * (1 - t) ** 0.7
        samples.append(value * envelope)
    return samples


# Tile picked up: a short wooden clack.
save("pickup", render([(0, 0.05, "noise", 0, 0.5), (0, 0.07, "tri", 180, 0.7)]))
# Tile dropped onto a square: a firmer, lower snap.
save("snap", render([(0, 0.04, "noise", 0, 0.6), (0, 0.09, "tri", 110, 0.9), (0.0, 0.05, "square", 70, 0.3)]))
# Illegal word: a low buzzer.
save("buzz", render([(0, 0.28, "square", 98, 0.6), (0, 0.28, "square", 104, 0.5)]))
# Bonus square / pot: bright two-note chime.
save("chime", render([(0, 0.18, "tri", note(12), 0.7), (0.09, 0.3, "tri", note(19), 0.7)]))
# Word played: a friendly blip.
save("play", render([(0, 0.07, "square", note(7), 0.35), (0.07, 0.1, "square", note(14), 0.35)]))
# Word stolen: rising fanfare.
fanfare = [(i * 0.1, 0.16, "square", note(s), 0.4) for i, s in enumerate([0, 4, 7, 12, 16, 19])]
fanfare.append((0.62, 0.5, "square", note(24), 0.45))
save("steal", render(fanfare))
# Tile locked: a metal click followed by a low clunk, like a padlock snapping shut.
save("lock", render([(0, 0.03, "noise", 0, 0.5), (0, 0.05, "square", note(19), 0.3), (0.07, 0.12, "tri", 90, 0.9)]))
# Happy jingle after the player scores: a quick rising arpeggio, a bright held chord and a few sparkles.
# The soundtrack is paused while it plays (JINGLE_MS in src/audio/sfx.tsx must be at least its length).
jingle = [(i * 0.09, 0.14, "square", note(s), 0.33) for i, s in enumerate([3, 7, 10, 15, 19, 22])]
jingle += [(0.62, 0.8, "tri", note(s), 0.4) for s in [15, 19, 22, 27]]
jingle += [(0.7 + i * 0.1, 0.12, "sine", note(s), 0.3) for i, s in enumerate([34, 39, 43])]
save("happy", render(jingle))
# Wool ball (wild tile) laid on a square: a cat's meow.
save("meow", meow())
# Pot collected: coin shower.
save("pot", render([(i * 0.045, 0.09, "square", note(19 + (i % 3) * 4), 0.35) for i in range(9)]))
# Bot's turn starts: soft tick.
save("turn", render([(0, 0.06, "sine", note(0), 0.5)]))
# Game over: descending phrase.
save("end", render([(i * 0.16, 0.3, "tri", note(s), 0.6) for i, s in enumerate([12, 7, 4, 0])]))
print("Wrote", len(list(OUT.glob("*.wav"))), "sounds to", OUT)
