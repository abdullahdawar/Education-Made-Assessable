"""Generate bounded private Northern Pashto language-capability trials."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import time
import wave

from imageio_ffmpeg import get_ffmpeg_exe

ROOT = Path(__file__).resolve().parents[1]
LAB = ROOT.parents[1] / "Narration-Lab"
RUNTIME = LAB / "models/pashto/omnivoice-research"
REVISION = "a650381a67905fd6ad08b323ed026b042a07b623"
WEIGHTS = ("017094167b5c9ed565a5076ac9b3b93c5ecf5c73", {
    "omnivoice-base-Q8_0.gguf": "2882d887921798aea13d45236556bdf8012842ab6f8cd2690943eead6289f298",
    "omnivoice-tokenizer-Q8_0.gguf": "75204fa566a8e30984e7a1066da6557184c9fd099c8f1bc0cb5b9415edfec255",
})


def fingerprint(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def main():
    drafts = json.loads((ROOT / "docs/peshawari-pashto-review-passages.json").read_text())
    roots = next(x for x in drafts if x["unit"] == "science-02" and x["section"] == "topic-1")
    benchmark = json.loads((ROOT / "docs/peshawari-pronunciation-benchmark.json").read_text())
    by_id = {row["id"]: row["ps"] for row in benchmark}
    sources = {"roots-and-stems": roots["speechText"], "held-out-01": by_id["held-out-01"],
               "everyday-11": by_id["everyday-11"]}
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--passage", choices=sources, action="append")
    cli.add_argument("--vocabulary", action="store_true", help="Render only the fixed vocabulary review set")
    args = cli.parse_args()
    if args.vocabulary:
        if args.passage:
            cli.error("--vocabulary uses its fixed set and cannot be combined with --passage")
        rows = json.loads((ROOT / "docs/peshawari-vocabulary-samples.json").read_text())
        sources = {row["id"]: row["simplified"] for row in rows}
        if len(sources) != 10 or any(hashlib.sha256(row["simplified"].encode()).hexdigest() != row["speechHash"]
                                      for row in rows):
            raise ValueError("Vocabulary review input changed or has duplicate IDs")
    revision = subprocess.check_output(["git", "-C", RUNTIME / "src", "rev-parse", "HEAD"], text=True).strip()
    if revision != REVISION:
        raise ValueError(f"Unexpected inference runtime {revision}")
    model, codec = [RUNTIME / "weights" / name for name in WEIGHTS[1]]
    for file, expected in zip((model,codec), WEIGHTS[1].values(), strict=True):
        if fingerprint(file) != expected:
            raise ValueError(f"Bad checkpoint hash for {file.name}")

    directory = LAB / "samples" / ("peshawari-vocabulary" if args.vocabulary else "peshawari-human-level")
    directory.mkdir(parents=True, exist_ok=True)
    manifest = LAB / "configuration" / ("peshawari-vocabulary-audio.json" if args.vocabulary else "peshawari-omnivoice.json")
    existing = json.loads(manifest.read_text()) if manifest.is_file() else []
    clips = list(existing)
    for passage in dict.fromkeys(args.passage or sources):
        script = sources[passage]
        if not script.strip():
            raise ValueError(f"Missing source for {passage}")
        speech_hash = hashlib.sha256(script.encode()).hexdigest()
        audio = directory / f"{passage}-omnivoice-{speech_hash[:12]}.wav"
        settings = dict(runtime=REVISION, revision=WEIGHTS[0], language="Northern Pashto",
                        languageCode="pbu", device="CPU", seed=721, steps=32, quantization="Q8_0")
        previous = next((row for row in existing if row["passage"] == passage and
                         row["speechHash"] == speech_hash and row["settings"] == settings), None)
        if previous and audio.is_file() and previous["audioHash"] == fingerprint(audio):
            print(f"{passage}: reused validated WAV", flush=True)
            continue
        with tempfile.TemporaryDirectory(dir=directory) as temp:
            wav = Path(temp) / "candidate.wav"
            command = [RUNTIME / "build/omnivoice-tts", "--model", model, "--codec", codec,
                       "--device", "CPU", "--lang", "Northern Pashto", "--seed", "721", "--steps", "32", "-o", wav]
            start = time.monotonic()
            run = subprocess.run(command, input=script, text=True, capture_output=True, timeout=480)
            elapsed = time.monotonic()-start
            print(passage, run.stderr[-4500:], flush=True)
            run.check_returncode()
            with wave.open(str(wav), "rb") as check:
                seconds = check.getnframes()/check.getframerate()
            if seconds < 1:
                raise ValueError("Missing render or source")
            subprocess.run([get_ffmpeg_exe(), "-nostdin", "-v", "error", "-xerror", "-i", wav,
                            "-f", "null", "-"], check=True)
            wav.replace(audio)
        clips = [row for row in clips if row["passage"] != passage]
        clips.append(dict(passage=passage, speechHash=speech_hash, label="OmniVoice Northern Pashto research candidate",
                          candidate="omnivoice-pbu-q8-0170941", url=audio.relative_to(LAB).as_posix(),
                          audioHash=fingerprint(audio), settings=settings, seconds=round(seconds, 3),
                          wallSeconds=round(elapsed, 2)))
        pending = manifest.with_suffix(".tmp")
        pending.write_text(json.dumps(clips, ensure_ascii=False,indent=2)+"\n")
        pending.replace(manifest)
        print(f"{passage}: {seconds:.3f}s audio / {elapsed:.2f}s CPU wall", flush=True)


if __name__ == "__main__":
    main()
