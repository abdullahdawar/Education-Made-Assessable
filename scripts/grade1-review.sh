#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
review="$PWD/output/local/grade1-review"
export EMA_DEV_PROFILE=grade1-review EMA_WEB_PORT=5187 EMA_API_PORT=8187 VITE_EMA_GRADE1_REVIEW=1
mode=${1:-start}
if [[ $mode == stop ]]; then exec bash scripts/dev.sh stop; fi
if [[ $mode == build || ! -f $review/import.json ]]; then
  python3 curriculum/tools/build-grade-1-review.py output/local/v2-grade-1 "$review" \
    --narration output/local/narration-review \
    --chrome "${EMA_CHROME_PATH:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
fi
if [[ $mode == build ]]; then exit 0; fi
export EMA_ASSETS="$review" EMA_BUNDLE="$review/import.json"
if [[ -s $review/tracks.json && $(cat "$review/tracks.json") != '[]' ]]; then
  export EMA_NARRATION_MANIFEST="$review/tracks.json" EMA_EXPERIMENTAL_NARRATION=1
fi
exec bash scripts/dev.sh start
