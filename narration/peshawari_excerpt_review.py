"""Render bounded Pashto excerpts for non-commercial, loopback-only Lab review."""
import argparse
import fcntl
import hashlib
import html
import json
import os
from pathlib import Path
import tempfile
import time

from imageio_ffmpeg import get_ffmpeg_exe

from omnivoice import OmniVoice, SETTINGS, segments

SUBJECTS = ("mathematics", "science", "pakistan-studies")
PROFILE = "omnivoice-pbu"
BITRATE = 64


def digest(value):
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def write(path, content):
    with tempfile.NamedTemporaryFile(
        "w", encoding="utf-8", dir=path.parent, delete=False
    ) as temporary:
        temporary.write(content)
    Path(temporary.name).replace(path)


def selections(directory, subjects):
    for subject in subjects:
        units = json.loads((directory / f"{subject}.json").read_text(encoding="utf-8"))["units"]
        unit = next(unit for unit in units if unit["position"] == 1 and unit["state"] == "published")
        if unit["grade"] != 3 or unit["subject"] != subject:
            raise ValueError(f"Unexpected unit for Grade 3 {subject}")
        lesson = unit["lessons"][0]
        source = lesson["body"]["ps"]
        parts = segments(source)
        if len(parts) < 3:
            raise ValueError(f"Expected at least three source segments for {subject}")
        excerpt = " ".join(parts[:2])
        yield subject, unit["slug"], lesson["id"], source, excerpt


def write_review(output, records):
    write(
        output / "manifest.json",
        json.dumps(
            {"profile": PROFILE, "settings": SETTINGS, "items": records},
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
    )
    cards = "".join(
        f'<section><h2>{html.escape(row["subject"])}</h2>'
        f'<p lang="ps" dir="rtl">{html.escape(row["excerpt"])}</p>'
        f'<audio controls preload="none" src="{html.escape(row["audio"], quote=True)}">'
        '</audio></section>'
        for row in records
    )
    write(
        output / "index.html",
        '<!doctype html><html lang="en"><meta charset="utf-8">'
        '<title>Private Grade 3 Pashto evaluation</title>'
        '<h1>Private Grade 3 Pashto evaluation</h1>'
        '<p>Non-commercial listening comparison. Full lesson admission and native approval remain pending.</p>'
        + cards
        + "</html>\n",
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--lab", type=Path, required=True, help="Independent local Narration Lab")
    parser.add_argument("--subject", action="append", choices=SUBJECTS, help="Defaults to all three subjects")
    args = parser.parse_args()

    os.umask(0o077)
    root = Path(__file__).resolve().parents[1]
    lab = args.lab.resolve()
    # Fail before creating output if the pinned runtime or assets are unverified.
    model = OmniVoice(lab)
    excerpts = list(selections(root / "curriculum/grade-3-v2", args.subject or SUBJECTS))
    output = lab / "samples/grade3-pashto-evaluation"
    output.mkdir(parents=True, exist_ok=True)
    cache = root / "output/local/grade3-review/pashto-evaluation-cache"
    cache.mkdir(parents=True, exist_ok=True)
    with (cache / "evaluation.lock").open("a") as lock:
        try:
            fcntl.flock(lock.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            parser.error("A private Pashto evaluation is already running")
        saved = output / "manifest.json"
        prior = json.loads(saved.read_text(encoding="utf-8")) if saved.exists() else {}
        records = prior.get("items", []) if prior.get("settings") == SETTINGS else []
        ffmpeg = get_ffmpeg_exe()
        for subject, unit, lesson, source, excerpt in excerpts:
            excerpt_hash = digest(excerpt)
            target = output / f"{subject}-{excerpt_hash[:12]}.mp3"
            previous = next((row for row in records if row["subject"] == subject), {})
            if (target.is_file() and previous.get("audio") == target.name
                    and previous.get("lessonSourceHash") == digest(source)
                    and previous.get("excerptHash") == excerpt_hash):
                with target.open("rb") as audio:
                    current_hash = hashlib.file_digest(audio, "sha256").hexdigest()
                if current_hash == previous.get("audioHash"):
                    print(f"cached {subject}", flush=True)
                    continue
            start = time.monotonic()
            duration, count = model.render(excerpt, target, ffmpeg, BITRATE, cache)
            with target.open("rb") as audio:
                audio_hash = hashlib.file_digest(audio, "sha256").hexdigest()
            record = {
                "subject": subject,
                "unit": unit,
                "lesson": lesson,
                "lessonSourceHash": digest(source),
                "excerpt": excerpt,
                "excerptHash": excerpt_hash,
                "audio": target.name,
                "audioHash": audio_hash,
                "bytes": target.stat().st_size,
                "duration": duration,
                "seconds": round(time.monotonic() - start, 2),
                "segments": count,
                "status": "technical-validation-native-listening-open",
            }
            records = [row for row in records if row["subject"] != subject] + [record]
            write_review(output, records)
            print(f"{subject}: {duration:.2f}s, {record['bytes']} bytes", flush=True)


if __name__ == "__main__":
    main()
