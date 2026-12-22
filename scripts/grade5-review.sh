#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

export EMA_DEV_PROFILE=grade5-initial-qa EMA_WEB_PORT=5499 EMA_API_PORT=8499
export EMA_ASSETS="$PWD/output/local/grade5-review"
export EMA_EXPERIMENTAL_NARRATION=1
unset EMA_BUNDLE EMA_NARRATION_MANIFEST

case "${1:-start}" in
  start|stop) exec bash scripts/dev.sh "${1:-start}" ;;
  health) exec curl --fail --silent --show-error http://127.0.0.1:5499/api/health ;;
  *) echo 'Usage: scripts/grade5-review.sh [start|stop|health]' >&2; exit 2 ;;
esac
