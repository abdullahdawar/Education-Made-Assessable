#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

lab=${EMA_NARRATION_LAB:?Set EMA_NARRATION_LAB to the independent Narration Lab path.}
assets="$PWD/output/local/grade3-review"
state="$PWD/output/local/dev-profiles/grade3-review"
manifest="$assets/english-tracks.json"
lock="$assets/english-render.lock"
mode=${1:-generate}
umask 077

case $mode in
  generate|import) ;;
  *) echo 'Usage: bash narration/grade3-english-review.sh [generate|import]' >&2; exit 2 ;;
esac

mkdir "$lock" || { echo 'Grade 3 English narration is already locked.' >&2; exit 1; }
trap 'rmdir "$lock"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

if [[ $mode == generate ]]; then
  "$lab/.venv/bin/python" narration/generate.py "$assets/import.json" \
    --lab "$lab" --assets "$assets" --manifest "$manifest" \
    --grade 3 --language en --subject mathematics
fi

"$lab/.venv/bin/python" narration/generate.py "$assets/import.json" \
  --lab "$lab" --assets "$assets" --manifest "$manifest" --validate-only
curl --fail --silent --show-error http://127.0.0.1:8197/api/health >/dev/null
read -r DB_SOCKET <"$state/running/socket"
test -S "$DB_SOCKET"
api="$(dirname "$DB_SOCKET")/api"
test -x "$api"
export DB_SOCKET DB_NAME=ema_platform_v2_dev DB_USER=ema_v2 EMA_ASSETS="$assets"
DB_PASSWORD=$(cat "$state/database-password")
export DB_PASSWORD
unset DB_ADDR
"$api" narration import "$manifest"
