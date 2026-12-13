#!/usr/bin/env bash
# Render an exact-source queue and register each completed track in an isolated review.
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
grade=${1:?Pass grade 2 through 6}
review=${2:?Pass the private grade-specific review bundle directory}
assets=${3:?Pass the isolated classroom asset directory}
state=${4:?Pass the isolated classroom development profile directory}
lab=${EMA_NARRATION_LAB:?Set the independent Narration Lab path}
[[ $grade =~ ^[2-6]$ && ${state##*/} == grade"$grade"-* ]] || exit 2
work="$assets/pashto-review"
mkdir -p "$work"
mkdir "$work/worker.lock" || { echo "Review worker already running." >&2; exit 1; }
trap 'rmdir "$work/worker.lock"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
python="$lab/.venv/bin/python"
plan_args=(--grade "$grade" --review "$review" --output "$work")
if [[ -n ${EMA_PASHTO_DRAFTS:-} ]]; then plan_args+=(--drafts "$EMA_PASHTO_DRAFTS"); fi
"$python" narration/pashto_admission.py "${plan_args[@]}"
manifest="$work/tracks.json"
"$python" -c 'import json,sys; print("\n".join("\t".join(r[k] for k in ("Subject","Unit","Section")) for r in json.load(open(sys.argv[1]))))' "$work/admitted.json" > "$work/jobs.tsv"
touch "$work/failures.tsv"
register() {
  local socket api
  read -r socket < "$state/running/socket" || return 1
  test -S "$socket" || return 1
  api="$(dirname "$socket")/api"
  (
    unset DB_ADDR
    export DB_SOCKET="$socket" DB_NAME=ema_platform_v2_dev DB_USER=ema_v2 EMA_ASSETS="$assets"
    DB_PASSWORD=$(cat "$state/database-password")
    export DB_PASSWORD
    "$api" narration import "$manifest"
  )
}
while IFS=$'\t' read -r subject unit section; do
  [[ -n $subject ]] || continue
  [[ ! -e $work/pause-requested ]] || break
  if "$python" narration/generate.py "$review/import.json" --grade "$grade" --language ps --lab "$lab" \
      --assets "$assets" --manifest "$manifest" --pashto-queue "$work/admitted.json" \
      --subject "$subject" --unit "$unit" --section "$section"; then
    if [[ -s $manifest ]] && ! register; then
      echo "Import pending. Resume to retry already verified tracks." >&2
    fi
  else
    printf '%s\t%s\t%s\n' "$subject" "$unit" "$section" >> "$work/failures.tsv"
  fi
done < "$work/jobs.tsv"
