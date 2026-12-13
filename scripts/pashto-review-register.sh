#!/usr/bin/env bash
# Snapshot renderer bookkeeping into the existing strict classroom import format.
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
assets=${1:?Pass the isolated classroom asset directory}
state=${2:?Pass the isolated classroom development profile directory}
mode=${3:-once}
[[ $mode == once || $mode == watch ]] || exit 2
work="$assets/pashto-review"
manifest="$work/tracks.json"
snapshot=$(mktemp "$work/.import.XXXXXX")
trap 'rm -f "$snapshot"' EXIT
last=
while true; do
  if [[ -s "$manifest" ]]; then
    PYTHONPATH=narration python3 - "$manifest" "$work/admitted.json" "$snapshot" "${state##*/}" <<'PY'
import json
import re
import sys
from pathlib import Path
from pashto_admission import classroom_snapshot, load

manifest, queue, snapshot, profile = sys.argv[1:]
grade = int(re.fullmatch(r"grade([2-6])-.+", profile)[1])
result = classroom_snapshot(load(Path(manifest)), load(Path(queue)), grade)
Path(snapshot).write_text(json.dumps(result))
PY
    checksum=$(shasum -a 256 "$snapshot")
    if [[ $checksum != "$last" && $(cat "$snapshot") != '[]' ]]; then
      read -r socket < "$state/running/socket" || socket=
      if [[ -S $socket ]]; then
        if (
          unset DB_ADDR
          export DB_SOCKET="$socket" DB_NAME=ema_platform_v2_dev DB_USER=ema_v2 EMA_ASSETS="$assets"
          DB_PASSWORD=$(cat "$state/database-password")
          export DB_PASSWORD
          "$(dirname "$socket")/api" narration import "$snapshot"
        ); then
          last=$checksum
        elif [[ $mode == once ]]; then
          exit 1
        fi
      elif [[ $mode == once ]]; then
        exit 1
      fi
    fi
  fi
  [[ $mode == watch && -d "$work/worker.lock" ]] || break
  sleep 20
done
