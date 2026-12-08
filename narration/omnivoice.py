"""Offline classroom adapter for the owner-approved OmniVoice setup."""
from array import array
import hashlib
import math
from pathlib import Path
import re
import subprocess
import tempfile
import wave

from omnivoice_trial import REVISION, WEIGHTS, fingerprint
from peshawari import prepare


SETTINGS = dict(runtime=REVISION, revision=WEIGHTS[0], language="Northern Pashto",
                languageCode="pbu", device="CPU", seed=721, steps=32, quantization="Q8_0")
RATE = 24000


def segments(text):
    # Keep intact sentences and split long prompts at existing phrase boundaries.
    return [part.strip() for part in re.split(r"(?<=[.!؟!?۔])\s+|\n+", prepare(text)) if part.strip()]


def checked_pcm(path):
    with wave.open(str(path), "rb") as stream:
        if (stream.getframerate(), stream.getnchannels(), stream.getsampwidth()) != (RATE, 1, 2):
            raise ValueError("Unexpected OmniVoice WAV format")
        pcm = stream.readframes(stream.getnframes())
    samples = array("h")
    samples.frombytes(pcm)
    if len(samples) < RATE // 4 or math.sqrt(sum(s*s for s in samples) / len(samples)) < 30:
        raise ValueError("Missing or silent speech segment")
    if sum(abs(s) >= 32760 for s in samples) > .001 * len(samples):
        raise ValueError("Clipped speech segment")
    return pcm


class OmniVoice:
    def __init__(self, lab):
        self.root = lab / "models/pashto/omnivoice-research"
        rev = subprocess.check_output(["git", "-C", self.root / "src", "rev-parse", "HEAD"], text=True).strip()
        if rev != REVISION:
            raise ValueError("Unexpected OmniVoice build revision")
        self.model, self.codec = [self.root / "weights" / name for name in WEIGHTS[1]]
        for path, expected in zip((self.model, self.codec), WEIGHTS[1].values(), strict=True):
            if fingerprint(path) != expected:
                raise ValueError(f"Unexpected OmniVoice asset hash for {path.name}")

    def render(self, source, target, ffmpeg, bitrate, cache):
        parts = segments(source)
        if not parts:
            raise ValueError("Empty Pashto source")
        target.parent.mkdir(parents=True, exist_ok=True)
        cache.mkdir(parents=True, exist_ok=True)
        seconds = []
        with tempfile.TemporaryDirectory(dir=target.parent) as temporary:
            scratch = Path(temporary)
            merged = scratch / "lesson.wav"
            with wave.open(str(merged), "wb") as output:
                output.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
                for index, part in enumerate(parts):
                    key = hashlib.sha256((str(SETTINGS) + "\n" + part).encode()).hexdigest()
                    path = cache / (key + ".wav")
                    if not path.exists():
                        rendered = scratch / "segment.wav"
                        subprocess.run([self.root / "build/omnivoice-tts", "--model", self.model, "--codec", self.codec,
                                        "--device", "CPU", "--lang", SETTINGS["language"], "--seed", str(SETTINGS["seed"]),
                                        "--steps", str(SETTINGS["steps"]), "-o", rendered],
                                       input=part, text=True, capture_output=True, check=True, timeout=480)
                        pcm = checked_pcm(rendered)
                        rendered.replace(path)
                    else:
                        pcm = checked_pcm(path)
                    duration = len(pcm)/(2*RATE)
                    if duration < .09 * len(part.split()):
                        raise ValueError(f"Segment {index+1} is implausibly short")
                    seconds.append(duration)
                    if index:
                        output.writeframes(b"\0\0" * (RATE//6))
                    output.writeframes(pcm)
            encoded = scratch / "lesson.mp3"
            subprocess.run([ffmpeg, "-nostdin", "-v", "error", "-i", merged, "-b:a", f"{bitrate}k", encoded], check=True)
            subprocess.run([ffmpeg, "-nostdin", "-v", "error", "-xerror", "-i", encoded, "-f", "null", "-"], check=True)
            encoded.replace(target)
        return sum(seconds) + (len(seconds)-1)/6, len(seconds)
