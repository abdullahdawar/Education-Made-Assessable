#!/usr/bin/env bash
# Render source-matched topics and update the isolated review after each attempt.
set -euo pipefail
cd "$(dirname "$0")/.."
work=output/local/grade1-omnivoice
lab=../../Narration-Lab
assets=output/local/grade1-review
case "${1:-queue}" in
  pause) touch "$work/pause-requested"; exit ;;
  status) python3 narration/grade1_progress.py; cat "$lab/configuration/grade1-generation-progress.json"; exit ;;
  resume) rm -f "$work/pause-requested"; set -- queue ;;
  smoke|queue) ;;
  *) echo 'Select smoke, queue, pause, resume or status.' >&2; exit 2 ;;
esac
queue="$work/${1:-queue}.json"
test -s "$queue"
lock="$work/batch-running"
mkdir "$lock" || { echo "A review batch already owns $lock." >&2; exit 1; }
trap 'rm -f "$lock/topics" "$lock/pid"; rmdir "$lock"' EXIT
printf '%s\n' "$$" >"$lock/pid"
trap 'exit 130' INT TERM
python3 -c 'import json,sys; print("\n".join("\t".join(row[k] for k in ("Subject","Unit","Section")) for row in json.load(open(sys.argv[1]))))' "$queue" >"$lock/topics"
failed=0
while IFS=$'\t' read -r subject unit section; do
  if [[ -f $work/pause-requested ]]; then
    echo "Paused between topics."
    break
  fi
  if ! "$lab/.venv/bin/python" narration/generate.py "$work/import.json" --lab "$lab" --assets "$assets" \
    --manifest "$work/ps-tracks.json" --grade 1 --language ps --pashto-queue "$queue" \
    --subject "$subject" --unit "$unit" --section "$section"; then
    failed=1
    printf '%s\t%s\t%s\t%s\n' "$(date -u '+%FT%TZ')" "$subject" "$unit" "$section" >> "$work/render-failures.tsv"
  fi
  python3 narration/grade1_omnivoice_review.py
  if curl -fsS --max-time 3 http://127.0.0.1:8195/api/health >/dev/null; then
    if ! EMA_DEMO_MODE=omnivoice bash scripts/ema-demo.sh import-omnivoice; then
      echo "Import deferred. The next batch or manual import can replay the manifest." >&2
    fi
  fi
done <"$lock/topics"
python3 narration/grade1_progress.py --record-batch
exit "$failed"
