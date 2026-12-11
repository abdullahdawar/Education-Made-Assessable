"""Generate a bounded private eSpeak comparison using the existing Lab engine."""
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import time
import wave

from imageio_ffmpeg import get_ffmpeg_exe
from peshawari import prepare

ROOT = Path(__file__).resolve().parents[1]
LAB = ROOT.parents[1] / "Narration-Lab"
ENGINE = LAB / "models/pashto/espeak-research"
REVISION = "ee9fa7cc4704d683020526f47a9655f14c8d5f4c"
PROBES = {"math-01", "math-02", "math-03", "everyday-11"}


def fingerprint(text):
    return hashlib.sha256(text.encode()).hexdigest()


def render(row, arm, source, voice, destination):
    directory = destination / row["id"]
    directory.mkdir(parents=True, exist_ok=True)
    settings = dict(revision=REVISION, voice=voice, speed=155, preprocessing=arm)
    identity = fingerprint(json.dumps([settings, source], ensure_ascii=False, sort_keys=True))
    audio = directory / f"{arm}-{identity[:12]}.mp3"
    command = [ENGINE / "install/bin/espeak-ng", f"--path={ENGINE / 'install/share'}", "-v", voice, "-s", "155"]
    ipa = subprocess.check_output([*command, "-q", "--ipa", "--stdin"], input=source, text=True).strip()
    with tempfile.TemporaryDirectory(dir=directory) as scratch:
        temporary = Path(scratch)
        start = time.perf_counter()
        subprocess.run([*command, "-w", temporary / "sample.wav", "--stdin"], input=source, text=True, check=True)
        elapsed = time.perf_counter() - start
        with wave.open(str(temporary / "sample.wav"), "rb") as wav:
            duration = wav.getnframes() / wav.getframerate()
        ffmpeg = get_ffmpeg_exe()
        subprocess.run([ffmpeg, "-nostdin", "-v", "error", "-i", temporary / "sample.wav",
                        "-b:a", "64k", temporary / "sample.mp3"], check=True)
        subprocess.run([ffmpeg, "-nostdin", "-v", "error", "-xerror", "-i", temporary / "sample.mp3",
                        "-f", "null", "-"], check=True)
        (temporary / "sample.mp3").replace(audio)
    return dict(arm=arm, input=source, ipa=ipa, settings=settings, seconds=round(duration, 3),
                synthesisSeconds=round(elapsed, 4), audio=audio.relative_to(LAB).as_posix(),
                audioHash=hashlib.sha256(audio.read_bytes()).hexdigest())


def main():
    revision = subprocess.check_output(["git", "-C", ENGINE / "src", "rev-parse", "HEAD"], text=True).strip()
    if revision != REVISION:
        raise ValueError(f"Unexpected eSpeak checkout {revision}")
    benchmark = json.loads((ROOT / "docs/peshawari-pronunciation-benchmark.json").read_text())
    destination = LAB / "samples/peshawari-correction"
    for row in benchmark:
        if row["id"] not in PROBES:
            continue
        source = row["ps"]
        if row["id"] == "everyday-11":
            row["clips"] = [render(row, "dialect-control", source, voice, destination)
                            for voice in ("ps", "ps-x-yusufzai")]
        else:
            row["clips"] = [render(row, "raw", source, "ps-x-yusufzai", destination),
                            render(row, "expanded", prepare(source), "ps-x-yusufzai", destination)]
        for clip in row["clips"]:
            print(row["id"], clip["arm"], clip["settings"]["voice"], clip["seconds"], clip["ipa"])
    path = LAB / "configuration/peshawari-correction.json"
    temporary = path.with_suffix(".tmp")
    temporary.write_text(json.dumps(benchmark, ensure_ascii=False, indent=2)+"\n")
    temporary.replace(path)


if __name__ == "__main__":
    main()
