"""Publish read-only generation and isolated database telemetry to the local Lab."""
import argparse
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import subprocess
import time

from grade1_omnivoice_review import LAB, LOCAL, ROOT, WORK, load, save, sha
from grade1_job_inventory import identity, reconcile
from generate import sections


def imported(clips):
    socket_file = LOCAL / "dev-profiles/grade1-omnivoice-review/running/socket"
    try:
        socket = socket_file.read_text().strip()
        result = subprocess.check_output([
            os.environ.get("EMA_MYSQL_BIN", "/usr/local/mysql/bin/mysql"), "--no-defaults",
            "--socket=" + socket, "-uroot", "-N", "ema_platform_v2_dev", "-e",
            """SELECT c.subject,u.slug,a.section_id,a.source_hash,a.audio_hash,a.config_hash,
                      n.config_hash,a.status,u.state,HEX(u.payload)
               FROM v2_narration a JOIN v2_narrators n ON n.id=a.narrator_id
               JOIN v2_units u ON u.id=a.unit_id JOIN v2_courses c ON c.id=u.course_id
               WHERE a.narrator_id='omnivoice-pbu' AND c.grade=1""",
        ], text=True, timeout=5, stderr=subprocess.DEVNULL)
    except (OSError, subprocess.SubprocessError):
        return None, None, set()
    manifest = {identity(clip): clip for clip in clips}
    registered, available = set(), set()
    for line in result.splitlines():
        subject, unit, section, source_hash, audio_hash, config, narrator_config, status, unit_state, payload = line.split("\t")
        key = "/".join((subject, unit, section))
        clip = manifest.get(key)
        if not clip or (source_hash, audio_hash, config) != tuple(
                clip[field] for field in ("SourceHash", "AudioHash", "ConfigHash")):
            continue
        registered.add(key)
        body = dict(sections(json.loads(bytes.fromhex(payload)))).get(section, {})
        if (config == narrator_config and unit_state == "published"
                and status in {"generated", "under-review", "approved", "published"}
                and sha(body.get("ps", "")) == source_hash):
            available.add(key)
    return len(registered), len(available), available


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
    topics, inventory = reconcile(raw, clips, active, failures)
    registered, available, playable = imported(raw)
    for key, topic in topics.items():
        topic["classroomPlayable"] = key in playable if available is not None else None
    for subject, counts in inventory.items():
        counts["playable"] = sum(key.startswith(subject + "/") for key in playable) if available is not None else None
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
        "vocabularyReviewed": reviewed, "inventory": inventory, "topics": topics,
        "fullEtaSeconds": wall / len(clips) * sum(
            row["state"] in {"queued", "running", "awaiting_import", "failed"}
            for row in topics.values()
        ) if clips else None,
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
        try:
            data = snapshot()
        except (OSError, ValueError) as error:
            if not args.watch:
                raise
            print(f"Progress snapshot deferred: {error}", flush=True)
            time.sleep(15)
            continue
        if args.record_batch:
            record_batch(data)
        if not args.watch:
            break
        time.sleep(15)


if __name__ == "__main__":
    main()
