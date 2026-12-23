#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
export EMA_DEV_PROFILE=unified-local EMA_WEB_PORT=5626 EMA_API_PORT=8626
export EMA_ASSETS="$PWD/output/local/unified-classroom"
export EMA_EXPERIMENTAL_NARRATION=1
state="$PWD/output/local/dev-profiles/$EMA_DEV_PROFILE"
origin="http://127.0.0.1:$EMA_WEB_PORT"

refresh() {
  mkdir "$EMA_ASSETS/.narration-refresh" || { echo 'Narration refresh already running.' >&2; return 1; }
  trap 'rmdir "$EMA_ASSETS/.narration-refresh"' EXIT
  python3 scripts/unified-narration.py "$EMA_ASSETS"
  read -r DB_SOCKET < "$state/running/socket"
  test -S "$DB_SOCKET"
  unset DB_ADDR
  DB_PASSWORD=$(cat "$state/database-password")
  export DB_SOCKET DB_PASSWORD DB_NAME=ema_platform_v2_dev DB_USER=ema_v2
  "$(dirname "$DB_SOCKET")/api" narration import "$EMA_ASSETS/narration-manifest.json"
}

case "${1:-start}" in
  start)
    export EMA_BUNDLE="$EMA_ASSETS/import.json"
    export EMA_NARRATION_MANIFEST="$EMA_ASSETS/narration-manifest.json"
    test -r "$EMA_BUNDLE" && test -r "$EMA_NARRATION_MANIFEST"
    exec bash scripts/dev.sh start
    ;;
  stop) exec bash scripts/dev.sh stop ;;
  restart) bash scripts/dev.sh stop; exec bash "$0" start ;;
  health) exec curl --fail --silent --show-error "$origin/api/health" ;;
  refresh-audio) refresh ;;
  *) echo 'Usage: bash scripts/unified-classroom.sh [start|stop|restart|health|refresh-audio]' >&2; exit 2 ;;
esac
