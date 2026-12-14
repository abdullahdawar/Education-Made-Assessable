"""Reconcile an English review queue with the local rendered manifest."""
import argparse
from collections import Counter
import json
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("queue", type=Path)
    parser.add_argument("manifest", type=Path)
    args = parser.parse_args()
    queue = json.loads(args.queue.read_text(encoding="utf-8"))
    tracks = json.loads(args.manifest.read_text(encoding="utf-8"))
    keys = ("grade", "subject", "unit", "topic", "sourceHash")
    plan = {
        tuple(row[k] for k in keys) + (voice,)
        for row in queue
        if row["language"] == "en" and row["status"] == "awaiting-generation"
        for voice in ("bella", "adam")
    }
    completed = {}
    for row in tracks:
        key = tuple(row[k] for k in ("Grade", "Subject", "Unit", "Section", "SourceHash", "Narrator"))
        if key in completed:
            raise SystemExit("Duplicate manifest identity")
        completed[key] = row
    current = completed.keys() & plan
    for subject in sorted({key[1] for key in plan}):
        eligible = {key for key in plan if key[1] == subject}
        rendered = [completed[key] for key in current & eligible]
        audio_seconds = sum(row["Duration"] for row in rendered)
        render_seconds = sum(row["GenerationSeconds"] for row in rendered)
        audio_bytes = sum(row["Bytes"] for row in rendered)
        throughput = audio_seconds / render_seconds if render_seconds else 0
        print(f"{subject}: {len(rendered)} rendered, {len(eligible) - len(rendered)} pending, "
              f"{audio_seconds:.2f} audio seconds, {audio_bytes} bytes, "
              f"{throughput:.2f} audio seconds per logged synthesis second")
    if stale := completed.keys() - plan:
        print(f"{len(stale)} manifest entries outside the current eligible plan")
    held = Counter((row["language"], row["status"]) for row in queue
                   if row["status"] != "awaiting-generation")
    for (language, status), count in sorted(held.items()):
        print(f"{language} {status}: {count} held source entries")


if __name__ == "__main__":
    main()
