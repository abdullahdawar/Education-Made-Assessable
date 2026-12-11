"""Observe the private Grade 1 batch and verify completion without launching synthesis."""
import argparse
import fcntl
import os
import subprocess
import sys
import time

from grade1_omnivoice_review import LAB, ROOT, SUBJECTS, WORK, load, save
from grade1_progress import record_batch, snapshot

TARGET = 79
OUTPUT = WORK / "completion"


def atomic_text(path, value):
    temporary = path.with_suffix(path.suffix + ".next")
    temporary.write_text(value, encoding="utf-8")
    temporary.replace(path)


def listening_pack(data):
    clips = load(WORK / "progress.json")["clips"]
    lines = [
        "# Grade 1 OmniVoice native-listening review",
        "",
        f"Technically validated {len(clips)} of {TARGET} unheld recordings.",
        "Each entry awaits native Peshawari Pashto listening. Check vocabulary and pronunciation, numbers and subject terminology, omissions or repetitions, pauses and continuity.",
        "Record the reviewer, date, decision and any timestamped correction. Keep the 15 Islamiyat exceptions in their separate qualified review.",
        "",
    ]
    for subject in SUBJECTS:
        lines.extend((f"## {subject.replace('-', ' ').title()}", ""))
        for clip in clips:
            if clip["subject"] != subject:
                continue
            key = "/".join(clip[field] for field in ("subject", "unit", "section"))
            lines.extend((
                f"### {clip['unit']} · {clip['section']}",
                "",
                f"[Play privately](http://127.0.0.1:8766/{clip['audio']}) · {clip['seconds']:.2f} seconds",
                "",
                f"Source SHA-256 `{data['topics'][key]['sourceHash']}`",
                "",
                '<div lang="ps" dir="rtl">', "", clip["source"], "", "</div>", "",
                "Decision _____ · Reviewer _____ · Date _____ · Notes _____", "",
            ))
    atomic_text(OUTPUT / "native-listening-review.md", "\n".join(lines))


def run(label, command, cwd=ROOT):
    with (OUTPUT / f"{label}.log").open("w", encoding="utf-8") as log:
        result = subprocess.run(command, cwd=cwd, stdout=log, stderr=subprocess.STDOUT, text=True)
    return result.returncode


def final_checks():
    review = WORK / "validation/bundle"
    curriculum = [sys.executable, "curriculum/tools/validate-grade-1.py", str(review),
                  "--inventory", str(OUTPUT / "curriculum-inventory.json"),
                  "--matrix", str(OUTPUT / "curriculum-matrix.json")]
    # Keep the established validation asset links and refresh the candidate bytes.
    atomic_text(review / "import.json", (WORK / "import.json").read_text())
    os.environ.setdefault("EMA_BROWSER_URL", "http://127.0.0.1:5195")
    os.environ.setdefault("EMA_CHROME_PATH", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
    os.environ.setdefault("EMA_DEMO_MODE", "omnivoice")
    commands = {
        "curriculum": curriculum,
        "database-content": ["bash", "scripts/ema-demo.sh", "validate-omnivoice-content"],
        "all-audio-decode": [str(LAB / ".venv/bin/python"), "narration/generate.py",
                             str(WORK / "import.json"), "--lab", str(LAB),
                             "--assets", "output/local/grade1-review", "--manifest",
                             str(WORK / "ps-import.json"), "--validate-only"],
        "narration-unit": [sys.executable, "-m", "unittest", "discover", "-s", "narration"],
        "database-regression": ["bash", "scripts/test-db.sh"],
        "classroom": ["node", "frontend/tests/browser/grade1-review.mjs"],
        "updated-pashto-content": ["node", "frontend/tests/browser/grade1-pashto-publication.mjs"],
        "all-classroom-delivery": ["node", "frontend/tests/browser/grade1-omnivoice-delivery.mjs"],
        "classroom-playback": ["node", "frontend/tests/browser/omnivoice-review.mjs"],
    }
    status = {name: run(name, command) for name, command in commands.items()}
    for name in ("test", "lint", "build"):
        status[f"frontend-{name}"] = run(f"frontend-{name}", ["npm", "run", name], ROOT / "frontend")
    return status


def observe():
    last = None
    while True:
        try:
            data = snapshot()
        except (ValueError, OSError) as error:
            print(f"Waiting for consistent manifests: {error}", flush=True)
            time.sleep(30)
            continue
        state = (data["validated"], data["available"], tuple(data["failed"]))
        if state != last:
            listening_pack(data)
            save(OUTPUT / "latest.json", data)
            print(f"Validated {state[0]}, playable {state[1]}, unresolved {len(state[2])}", flush=True)
            last = state
        lock = WORK / "batch-running"
        running = lock.exists()
        owner_file = lock / "pid"
        if owner_file.exists():
            try:
                os.kill(int(owner_file.read_text().strip()), 0)
            except ProcessLookupError:
                print("A stale batch lock remains. Preserve the manifests and use the documented recovery.", flush=True)
                running = False
            except (FileNotFoundError, ValueError):
                running = lock.exists()
        if not running and data["available"] is not None and data["available"] < data["validated"]:
            run("replay-import", ["env", "EMA_DEMO_MODE=omnivoice", "bash", "scripts/ema-demo.sh", "import-omnivoice"])
        if not running and data["validated"] == TARGET and data["available"] == TARGET:
            if any(row["state"] not in {"held", "validated"} for row in data["topics"].values()):
                raise ValueError("Final reconciliation includes unfinished records")
            status = final_checks()
            data = snapshot()
            clips = load(WORK / "progress.json")["clips"]
            data["generationWallSeconds"] = sum(clip["generationSeconds"] for clip in clips)
            data["checks"] = status
            data["gitCheckpoint"] = subprocess.check_output(["git", "rev-parse", "HEAD"], text=True).strip()
            save(OUTPUT / "final.json", data)
            results = ["# Grade 1 OmniVoice final verification", "",
                       "| Subject | Playable | Qualified-review holds |",
                       "| --- | ---: | ---: |"]
            for subject, counts in data["inventory"].items():
                results.append(f"| {subject} | {counts.get('playable', 0)} | {counts.get('held', 0)} |")
            results.extend(("", f"Cumulative rendering time {data['generationWallSeconds']:.2f} seconds.",
                            f"Final MP3 storage {data['bytes']} bytes.",
                            f"Audio duration {data['duration']:.2f} seconds.",
                            f"Local Git checkpoint `{data['gitCheckpoint']}`.", "",
                            "Native listening and distribution clearance remain pending.", ""))
            results.extend(f"- {name} · {'passed' if code == 0 else 'failed, see log'}" for name, code in status.items())
            atomic_text(OUTPUT / "final-report.md", "\n".join(results) + "\n")
            record_batch(data)
            return int(any(status.values()))
        if not running and data["validated"] < TARGET:
            print("Renderer exited with outstanding jobs. Check its log and preserved queue before resuming.", flush=True)
            return 1
        time.sleep(30)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--watch", action="store_true")
    args = parser.parse_args()
    OUTPUT.mkdir(parents=True, exist_ok=True)
    with (OUTPUT / "watch.lock").open("w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        if args.watch:
            return observe()
        data = snapshot()
        listening_pack(data)
        save(OUTPUT / "latest.json", data)
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
