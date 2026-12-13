#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

lab=${EMA_NARRATION_LAB:?Set EMA_NARRATION_LAB to the independent Narration Lab path.}
grade=${EMA_ENGLISH_REVIEW_GRADE:-3}
[[ $grade =~ ^[3-6]$ ]] || { echo 'Select an English review grade from 3 through 6.' >&2; exit 2; }
api_port=$((8194 + grade))
assets="$PWD/output/local/grade$grade-review"
state="$PWD/output/local/dev-profiles/grade$grade-review"
subjects=(--subject mathematics --subject english --subject science --subject pakistan-studies)
if (( grade >= 4 )); then subjects+=(--subject computer-science); fi
manifest="$assets/english-tracks.json"
lock="$assets/english-render.lock"
mode=${1:-generate}
umask 077

case $mode in
  generate|import) ;;
  *) echo 'Usage: bash narration/grade3-english-review.sh [generate|import]' >&2; exit 2 ;;
esac

snapshot=
generation_lock=false
cleanup() {
  if [[ -n $snapshot ]]; then rm -f "$snapshot"; fi
  if [[ $generation_lock == true ]]; then rmdir "$lock"; fi
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

if [[ $mode == generate ]]; then
  mkdir "$lock" || { echo "Grade $grade English narration is already locked." >&2; exit 1; }
  generation_lock=true
  "$lab/.venv/bin/python" narration/generate.py "$assets/import.json" \
    --lab "$lab" --assets "$assets" --manifest "$manifest" \
    --grade "$grade" --language en "${subjects[@]}"
fi

# The renderer replaces the manifest atomically. Use one immutable revision for
# validation and import even when a renderer is adding additional recordings.
snapshot=$(mktemp "$assets/.english-import.XXXXXX")
cp "$manifest" "$snapshot"
"$lab/.venv/bin/python" narration/generate.py "$assets/import.json" \
  --lab "$lab" --assets "$assets" --manifest "$snapshot" --validate-only
curl --fail --silent --show-error "http://127.0.0.1:$api_port/api/health" >/dev/null
read -r DB_SOCKET <"$state/running/socket"
test -S "$DB_SOCKET"
api="$(dirname "$DB_SOCKET")/api"
test -x "$api"
export DB_SOCKET DB_NAME=ema_platform_v2_dev DB_USER=ema_v2 EMA_ASSETS="$assets"
DB_PASSWORD=$(cat "$state/database-password")
export DB_PASSWORD
unset DB_ADDR
"$api" narration import "$snapshot"
