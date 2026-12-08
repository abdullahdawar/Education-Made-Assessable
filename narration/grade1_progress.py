"""Publish read-only generation and isolated database telemetry to the local Lab."""
import argparse
from datetime import datetime, timezone
import os
from pathlib import Path
import re
import subprocess
import time

from grade1_omnivoice_review import LAB, LOCAL, ROOT, WORK, load, save


def imported(clips):
    socket_file = LOCAL / "dev-profiles/grade1-omnivoice-review/running/socket"
    try:
        socket = socket_file.read_text().strip()
        result = subprocess.check_output([
            os.environ.get("EMA_MYSQL_BIN", "/usr/local/mysql/bin/mysql"), "--no-defaults",
            "--socket=" + socket, "-uroot", "-N", "ema_platform_v2_dev", "-e",
            "SELECT audio_hash,status FROM v2_narration WHERE narrator_id='omnivoice-pbu'",
        ], text=True, timeout=3, stderr=subprocess.DEVNULL)
        rows = dict(line.split("\t") for line in result.splitlines())
    except (OSError, subprocess.SubprocessError):
        return None, None
    hashes = {clip["AudioHash"] for clip in clips}
    servable = {"generated", "under-review", "approved", "published"}
    return len(hashes & rows.keys()), sum(rows.get(digest) in servable for digest in hashes)


def snapshot():
    progress = load(WORK / "progress.json")
    clips = progress["clips"]
    active = []
    processes = subprocess.check_output(["ps", "-axo", "command"], text=True)
    for line in processes.splitlines():
        if "narration/generate.py" in line and "grade1-omnivoice/ps-tracks.json" in line:
            match = re.search(r"--subject ([\w-]+) --unit ([\w-]+) --section ([\w/-]+)", line)
            if match:
                active.append("/".join(match.groups()))
    failure_file = WORK / "render-failures.tsv"
    attempts = failure_file.read_text().splitlines() if failure_file.exists() else []
    completed = {"/".join(clip[field] for field in ("subject", "unit", "section")) for clip in clips}
    failures = {"/".join(line.split("\t")[1:]) for line in attempts} - completed
    duration = sum(c["seconds"] for c in clips)
    wall = sum(c["generationSeconds"] for c in clips)
    queued = sum(s["queued"] for s in progress["subjects"].values())
    raw = load(WORK / "ps-tracks.json")
    registered, available = imported(raw)
    next_bundle = WORK / "next/editorial-verified.json"
    editorial_queue = WORK / "next/ready-queue.json"
    editorial = ROOT / "curriculum/grade-1-v2/peshawari"
    written_only = sum(bool(row.get("narrationHold")) for path in editorial.glob("*-plain-language.json")
                       for row in load(path))
    reviewed = len(load(editorial_queue)) + written_only if next_bundle.exists() and editorial_queue.exists() else queued
    data = {
        "updated": datetime.now(timezone.utc).isoformat(),
        "checkpoint": max((c["settings"]["review"]["GeneratedAt"] for c in clips), default=None),
        "subjects": progress["subjects"], "active": active, "failed": sorted(failures),
        "completed": len(raw), "validated": len(clips), "imported": registered, "available": available,
        "duration": duration, "bytes": sum(c["bytes"] for c in clips),
        "vocabularyReviewed": reviewed,
        "realTimeFactor": wall / duration if duration else None,
        "queuedEtaSeconds": wall / len(clips) * max(0, queued - len(clips)) if clips else None,
    }
    save(LAB / "configuration/grade1-generation-progress.json", data)
    return data


def record_batch(data):
    progress = ROOT / "docs/grade-1-omnivoice-integration-checkpoint.md"
    marker = "<!-- latest batch snapshot -->"
    current = progress.read_text().split(marker, 1)[0].rstrip()
    queue = sum(subject["queued"] for subject in data["subjects"].values())
    counts = (
        f"Source-reviewed topics {data['vocabularyReviewed']}. Admitted jobs {queue}. "
        f"Technically validated {data['validated']}. Imported {data['imported']}. "
        f"Classroom-servable {data['available']}. Pending native listening {data['validated']}. "
        f"Unresolved render failures {len(data['failed'])}."
    )
    updated = progress.with_suffix(".md.next")
    updated.write_text(f"{current}\n\n{marker}\n\n## Latest batch snapshot\n\n{data['updated']} · {counts}\n")
    updated.replace(progress)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--watch", action="store_true")
    parser.add_argument("--record-batch", action="store_true")
    args = parser.parse_args()
    while True:
        data = snapshot()
        if args.record_batch:
            record_batch(data)
        if not args.watch:
            break
        time.sleep(15)


if __name__ == "__main__":
    main()
