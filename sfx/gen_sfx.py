import wave
from pathlib import Path
import numpy as np

SFX_DIR = Path(__file__).resolve().parent
SR = 48000


def write_wav(path: Path, samples: np.ndarray) -> None:
    samples = np.clip(samples, -0.98, 0.98)
    pcm = (samples * 32767.0).astype(np.int16)
    stereo = np.column_stack([pcm, pcm])
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(stereo.tobytes())


def make_whoosh(dur: float = 0.65) -> np.ndarray:
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(42)
    noise = rng.normal(0, 1, len(t))
    # Simple sweeping bandpass approximation via resonant sine-modulated noise + low sweep
    env = np.sin(np.pi * (t / dur)) ** 1.8
    # Cumulative smoothing for warm air whoosh
    alpha = 0.08
    filtered = np.zeros_like(noise)
    acc = 0.0
    for i, x in enumerate(noise):
        acc = acc * (1.0 - alpha) + x * alpha
        filtered[i] = acc
    sub = 0.35 * np.sin(2 * np.pi * (95 - 45 * (t / dur)) * t)
    sig = (filtered * 2.4 + sub) * env
    return sig / (np.max(np.abs(sig)) + 1e-6) * 0.7


def make_thud(dur: float = 0.85) -> np.ndarray:
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    freq = 115.0 * np.exp(-t * 5.2) + 34.0
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = np.exp(-t * 4.2) * (1.0 - np.exp(-t * 180.0))
    sig = np.sin(phase) * env + 0.25 * np.sin(phase * 2.0) * np.exp(-t * 9.0)
    return sig / (np.max(np.abs(sig)) + 1e-6) * 0.8


def make_snap(dur: float = 0.45) -> np.ndarray:
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    click = (
        np.sin(2 * np.pi * 880 * t) * np.exp(-t * 32.0)
        + 0.7 * np.sin(2 * np.pi * 1320 * t) * np.exp(-t * 24.0)
        + 0.45 * np.sin(2 * np.pi * 440 * t) * np.exp(-t * 11.0)
    )
    return click / (np.max(np.abs(click)) + 1e-6) * 0.75


def make_ambient_bed(dur: float = 85.0) -> np.ndarray:
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    # Soft warm cosmic D-minor/sus2 pad well below narration
    pad = (
        0.50 * np.sin(2 * np.pi * 73.42 * t)
        + 0.30 * np.sin(2 * np.pi * 110.00 * t + 0.4)
        + 0.20 * np.sin(2 * np.pi * 146.83 * t + 1.1)
        + 0.12 * np.sin(2 * np.pi * 220.00 * t + 0.7)
    )
    lfo = 0.82 + 0.18 * np.sin(2 * np.pi * 0.08 * t)
    fade_in = np.clip(t / 1.5, 0.0, 1.0)
    fade_out = np.clip((dur - t) / 2.0, 0.0, 1.0)
    sig = pad * lfo * fade_in * fade_out
    return sig / (np.max(np.abs(sig)) + 1e-6) * 0.5


def main() -> None:
    write_wav(SFX_DIR / "whoosh.wav", make_whoosh())
    write_wav(SFX_DIR / "thud.wav", make_thud())
    write_wav(SFX_DIR / "snap.wav", make_snap())
    write_wav(SFX_DIR / "ambient_bed.wav", make_ambient_bed())
    print("Generated SFX WAVs in", SFX_DIR)


if __name__ == "__main__":
    main()
