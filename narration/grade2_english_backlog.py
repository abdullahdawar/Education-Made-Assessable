"""Render verified Grade 2 English jobs one course at a time, outside classroom storage."""

import argparse
import fcntl
import json
import subprocess
import sys
from pathlib import Path

from generate import digest, sections

COURSES = ("english", "mathematics", "science", "pakistan-studies")


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def eligible_bundle(units, queue):
    pending = {}
    for job in queue:
        if (job["grade"], job["language"], job["status"]) != (2, "en", "awaiting-generation"):
            continue
        key = (job["subject"], job["unit"], job["topic"])
        if job["subject"] not in COURSES or key in pending:
            raise ValueError(f"Unexpected or duplicate English queue entry: {key}")
        pending[key] = job["sourceHash"]

    prepared = []
    for unit in units:
        if unit["grade"] != 2 or unit["state"] != "published" or unit["subject"] not in COURSES:
            continue
        lessons = []
        for topic, body in sections(unit):
            key = (unit["subject"], unit["slug"], topic)
            if key not in pending:
                continue
            source = body.get("en", "")
            if not source.strip() or pending.pop(key) != digest(source):
                raise ValueError(f"English queue and source disagree: {key}")
            lessons.append({"id": topic, "body": {"en": source}})
        if lessons:
            prepared.append({
                **{key: unit[key] for key in ("grade", "subject", "slug", "state")},
                "lessons": lessons,
            })
    if pending or not prepared:
        raise ValueError(f"Unmatched English queue entries: {sorted(pending)}")
    return {"units": prepared}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("review", type=Path, help="Grade 2 review bundle and queue directory")
    parser.add_argument("--lab", type=Path, required=True)
    parser.add_argument("--stage", type=Path, required=True, help="Separate local narration staging directory")
    parser.add_argument("--plan-only", action="store_true", help="Check the queue without generating audio")
    args = parser.parse_args()
    if args.stage.resolve().is_relative_to(args.review.resolve()):
        parser.error("Use a staging directory outside the Grade 2 classroom asset root")

    bundle = eligible_bundle(load(args.review / "import.json")["units"], load(args.review / "narration-queue.json"))
    for subject in COURSES:
        count = sum(len(unit["lessons"]) for unit in bundle["units"] if unit["subject"] == subject)
        print(f"{subject}: {count} source passages, {count * 2} narrator jobs", flush=True)
    if args.plan_only:
        return

    args.stage.mkdir(parents=True, exist_ok=True)
    with (args.stage / "generation.lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            parser.error("A Grade 2 narration worker already owns this staging directory")
        plan = args.stage / "eligible-source-bundle.json"
        plan.write_text(json.dumps(bundle, ensure_ascii=False), encoding="utf-8")
        common = [
            sys.executable, str(Path(__file__).with_name("generate.py")), str(plan),
            "--lab", str(args.lab), "--assets", str(args.stage),
            "--manifest", str(args.stage / "tracks.json"),
        ]
        failed = False
        for subject in COURSES:
            result = subprocess.run([*common, "--grade", "2", "--subject", subject, "--language", "en"])
            failed |= result.returncode != 0
        result = subprocess.run([*common, "--validate-only"])
        return int(failed or result.returncode != 0)


if __name__ == "__main__":
    sys.exit(main())
