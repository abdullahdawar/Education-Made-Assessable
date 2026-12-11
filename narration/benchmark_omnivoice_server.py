"""Compare the approved CLI and a persistent CPU server on the same short prompt."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import time
from urllib.error import URLError
from urllib.request import Request, urlopen

from omnivoice import OmniVoice, SETTINGS, checked_pcm


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("lab", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--port", default=18766, type=int)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    engine = OmniVoice(args.lab.resolve())
    bin_dir = engine.root / "build"
    flags = ["--model", engine.model, "--codec", engine.codec, "--device", "CPU", "--lang", SETTINGS["language"]]
    prompt = "دا کتاب دی."
    base = f"http://127.0.0.1:{args.port}"
    measurements = {}
    with (args.output / "runtime.log").open("wb") as log:
        started = time.monotonic()
        cli_wav = args.output / "cli.wav"
        subprocess.run([bin_dir / "omnivoice-tts", *flags, "--seed", str(SETTINGS["seed"]),
                        "--steps", str(SETTINGS["steps"]), "-o", cli_wav],
                       input=prompt.encode(), stdout=log, stderr=log, timeout=480, check=True)
        measurements["cli_wall_seconds"] = time.monotonic() - started
        started = time.monotonic()
        server = subprocess.Popen([bin_dir / "tts-server", *flags, "--host", "127.0.0.1", "--port", str(args.port)],
                                  stdin=subprocess.DEVNULL, stdout=log, stderr=log)
        try:
            while True:
                if server.poll() is not None or time.monotonic() - started > 90:
                    raise RuntimeError("Benchmark server failed readiness")
                try:
                    with urlopen(base + "/health", timeout=1):
                        break
                except URLError:
                    time.sleep(.25)
            measurements["server_load_seconds"] = time.monotonic() - started
            for label in ("first", "warm"):
                request = Request(base + "/v1/audio/speech", json.dumps({
                    "input": prompt, "language": SETTINGS["language"], "seed": SETTINGS["seed"],
                    "response_format": "wav",
                }).encode(), {"Content-Type": "application/json"})
                started = time.monotonic()
                with urlopen(request, timeout=480) as response:
                    data = response.read()
                measurements[f"{label}_server_wall_seconds"] = time.monotonic() - started
                (args.output / f"{label}.wav").write_bytes(data)
        finally:
            server.terminate()
            server.wait(timeout=10)
    for name in ("cli", "first", "warm"):
        pcm = checked_pcm(args.output / f"{name}.wav")
        measurements[f"{name}_pcm_sha256"] = hashlib.sha256(pcm).hexdigest()
        measurements[f"{name}_audio_seconds"] = len(pcm) / 48000
    report = json.dumps(measurements, indent=2)
    (args.output / "report.json").write_text(report + "\n")
    print(report)


if __name__ == "__main__":
    main()
