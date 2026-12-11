#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

export EMA_DEV_PROFILE=grade3-review EMA_WEB_PORT=5197 EMA_API_PORT=8197
export EMA_ASSETS="$PWD/output/local/grade3-review"
unset EMA_BUNDLE EMA_NARRATION_MANIFEST

case "${1:-start}" in
  start)
    if [[ -f "$EMA_ASSETS/import.json" ]]; then
      export EMA_BUNDLE="$EMA_ASSETS/import.json"
    fi
    exec bash scripts/dev.sh start
    ;;
  stop)
    exec bash scripts/dev.sh stop
    ;;
  health)
    curl --fail --silent --show-error http://127.0.0.1:8197/api/health
    curl --fail --silent --show-error http://127.0.0.1:5197/api/v2/grades >/dev/null
    ;;
  *)
    echo 'Usage: scripts/grade3-review.sh [start|stop|health]' >&2
    exit 2
    ;;
esac
