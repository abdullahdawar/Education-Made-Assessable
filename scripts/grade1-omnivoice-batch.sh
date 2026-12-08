#!/usr/bin/env bash
# Render source-matched topics and update the isolated review after each attempt.
set -euo pipefail
cd "$(dirname "$0")/.."
work=output/local/grade1-omnivoice
lab=../../Narration-Lab
assets=output/local/grade1-review
queue="$work/${1:-queue}.json"
case "${1:-queue}" in smoke|queue) ;; *) echo 'Select smoke or queue.' >&2; exit 2 ;; esac
test -s "$queue"
lock="$work/batch-running"
mkdir "$lock" || { echo "A review batch already owns $lock." >&2; exit 1; }
trap 'rmdir "$lock"' EXIT
trap 'exit 130' INT TERM
python3 -c 'import json,sys; print("\n".join("\t".join(row[k] for k in ("Subject","Unit","Section")) for row in json.load(open(sys.argv[1]))))' "$queue" >"$lock/topics"
trap 'rm -f "$lock/topics"; rmdir "$lock"' EXIT
failed=0
while IFS=$'\t' read -r subject unit section; do
  if ! "$lab/.venv/bin/python" narration/generate.py "$work/import.json" --lab "$lab" --assets "$assets" \
    --manifest "$work/ps-tracks.json" --grade 1 --language ps --pashto-queue "$queue" \
    --subject "$subject" --unit "$unit" --section "$section"; then
    failed=1
    printf '%s\t%s\t%s\t%s\n' "$(date -u '+%FT%TZ')" "$subject" "$unit" "$section" >> "$work/render-failures.tsv"
  fi
  python3 narration/grade1_omnivoice_review.py
  if curl -fsS --max-time 3 http://127.0.0.1:8195/api/health >/dev/null; then
    EMA_DEMO_MODE=omnivoice bash scripts/ema-demo.sh import-omnivoice
  fi
done <"$lock/topics"
exit "$failed"
