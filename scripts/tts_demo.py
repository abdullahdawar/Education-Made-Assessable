"""Generate a new private English recording with the EMA Narration Lab."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import time

ROOT = Path(__file__).resolve().parents[1]
LAB = ROOT.parents[1] / "Narration-Lab"


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--voice", choices=("af_bella", "am_adam"), required=True)
    source = cli.add_mutually_exclusive_group(required=True)
    source.add_argument("--text")
    source.add_argument("--counting", action="store_true")
    args = cli.parse_args()
    if args.counting:
        bundle = ROOT / "output/local/peshawari-pashto/import.json"
        units = json.loads(bundle.read_text())["units"]
        text = next(unit for unit in units if unit["slug"] == "counting")["lessons"][0]["body"]["en"]
    else:
        text = args.text.strip()
        if not text:
            cli.error("Give a nonempty English sentence")
    sys.path.insert(0, str(LAB / "scripts"))
    from bilingual import load, speech_text
    from imageio_ffmpeg import get_ffmpeg_exe
    from narrate import KokoroProvider, normalize_text, render
    from pacing import resolve

    dictionary = load(LAB / "configuration/bilingual-pronunciation.json")["en"]
    spoken = speech_text(text, dictionary)
    speed, pauses = resolve(LAB / "configuration/pacing.json", 1, None, None, True, {})
    print(f"Kokoro-82M v1.0 FP32 / ONNX Runtime CPU / {args.voice} / {speed}×", flush=True)
    print(f"Source\n{text}\nNormalized rendering input\n{normalize_text(spoken)}", flush=True)
    parent = ROOT / "output/local/presentation/tts"
    parent.mkdir(parents=True, exist_ok=True)
    directory = Path(tempfile.mkdtemp(prefix=args.voice + "-", dir=parent))
    start = time.monotonic()
    provider = KokoroProvider("fp32")
    load_seconds = time.monotonic()-start
    result = render(provider, dict(text=spoken, voice=args.voice, lang="en-us", speed=speed, pacing=pauses),
                    directory, [64], True, True)
    audio = directory / "64.mp3"
    subprocess.run([get_ffmpeg_exe(), "-nostdin", "-v", "error", "-xerror", "-i", audio, "-f", "null", "-"], check=True)
    print(f"Model load {load_seconds:.2f}s / synthesis {result['synthesis_seconds']:.2f}s / "
          f"audio {result['seconds']:.2f}s / peak RSS {result['peak_rss_bytes']/1048576:.0f} MiB")
    print(audio)
    (directory / "result.json").write_text(json.dumps(dict(voice=args.voice, input=text, normalized=normalize_text(spoken),
      load_seconds=load_seconds, synthesis_seconds=result["synthesis_seconds"], audio_seconds=result["seconds"],
      peak_rss_bytes=result["peak_rss_bytes"], output=str(audio)), ensure_ascii=False, indent=2)+"\n")


if __name__ == "__main__":
    main()
