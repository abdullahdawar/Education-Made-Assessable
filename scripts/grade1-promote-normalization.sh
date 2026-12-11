#!/usr/bin/env bash
# Run between batches after verifying the replacement lesson PDFs.
set -euo pipefail
cd "$(dirname "$0")/.."
work=output/local/grade1-omnivoice
lock="$work/batch-running"
mkdir "$lock" || { echo "A review batch owns $lock." >&2; exit 1; }
trap 'rm -f "$lock/pid"; rmdir "$lock"' EXIT
printf '%s\n' "$$" >"$lock/pid"
python3 narration/grade1_promote_normalization.py
python3 narration/grade1_progress.py
EMA_DEMO_MODE=omnivoice bash scripts/ema-demo.sh import-omnivoice-content
cp -n "$work/import.json" "$work/next/previous-import.json"
cp -n "$work/queue.json" "$work/next/previous-queue.json"
cp "$work/next/ready-import.json" "$work/import.next.json"
cp "$work/next/ready-queue.json" "$work/queue.next.json"
mv "$work/import.next.json" "$work/import.json"
mv "$work/queue.next.json" "$work/queue.json"
python3 narration/grade1_omnivoice_review.py
