#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

export EMA_DEV_PROFILE=grade4-review EMA_WEB_PORT=5198 EMA_API_PORT=8198
export EMA_ASSETS="$PWD/output/local/grade4-review"
unset EMA_BUNDLE EMA_NARRATION_MANIFEST
export EMA_EXPERIMENTAL_NARRATION=1

case "${1:-start}" in
  start)
    if [[ -f "$EMA_ASSETS/import.json" ]]; then
      export EMA_BUNDLE="$EMA_ASSETS/import.json"
    fi
    exec bash scripts/dev.sh start
    ;;
  import)
    state="$PWD/output/local/dev-profiles/$EMA_DEV_PROFILE"
    curl --fail --silent --show-error http://127.0.0.1:8198/api/health >/dev/null
    read -r DB_SOCKET < "$state/running/socket"
    test -S "$DB_SOCKET"
    export DB_SOCKET DB_NAME=ema_platform_v2_dev DB_USER=ema_v2
    DB_PASSWORD=$(cat "$state/database-password")
    export DB_PASSWORD
    unset DB_ADDR
    exec "$(dirname "$DB_SOCKET")/api" content import "$EMA_ASSETS/import.json"
    ;;
  stop)
    exec bash scripts/dev.sh stop
    ;;
  health)
    curl --fail --silent --show-error http://127.0.0.1:8198/api/health
    curl --fail --silent --show-error http://127.0.0.1:5198/api/v2/grades >/dev/null
    ;;
  *)
    echo 'Usage: scripts/grade4-review.sh [start|import|stop|health]' >&2
    exit 2
    ;;
esac
