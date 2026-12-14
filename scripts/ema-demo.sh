#!/usr/bin/env bash
# Isolated presentation orchestration around the existing development launcher.
set -euo pipefail
cd "$(dirname "$0")/.."
root=$PWD
state="$root/output/local/presentation"
lab="$root/../../Narration-Lab"
profile=ema-presentation
web=http://127.0.0.1:5193
api=http://127.0.0.1:8193
lab_url=http://127.0.0.1:8766
base="$root/output/local/grade1-review"
bundle="$root/output/local/peshawari-pashto"
web_port=5193
api_port=8193
if [[ ${EMA_DEMO_MODE:-} == omnivoice ]]; then
  profile=grade1-omnivoice-review
  state="$root/output/local/grade1-omnivoice"
  bundle="$state"
  web_port=5195
  api_port=8195
  web="http://127.0.0.1:$web_port"
  api="http://127.0.0.1:$api_port"
fi
mkdir -p "$state"
umask 077

probe() { curl --silent --fail --max-time 3 -o /dev/null "$1"; }
lab_health() { probe "$lab_url/urdu-review.html" && probe "$lab_url/peshawari-review.html"; }
platform_health() { probe "$api/api/health" && probe "$web/grades/1" && probe "$web/api/v2/grades/1/subjects"; }
urls() {
  printf '%s\n' "Homepage $web/" "Grade 1 $web/grades/1" "API $api/api/v2/grades" "Health $api/api/health" \
    "Narration Lab $lab_url/" "Urdu $lab_url/urdu-review.html" "Peshawari $lab_url/peshawari-review.html" \
    "Workspace $root/../../EMA.code-workspace" "Meeting guide $root/presentation/00_START_HERE.md"
}
check_tts() {
  test -x "$lab/.venv/bin/python" || { echo 'Narration Lab Python environment is missing.' >&2; return 1; }
  for file in model.onnx voices.bin; do test -s "$lab/models/kokoro/$file" || return 1; done
  "$lab/.venv/bin/python" -c 'import kokoro_onnx, onnxruntime, imageio_ffmpeg'
}
start_lab() {
  if lab_health; then echo 'Using the existing loopback Narration Lab.'; return; fi
  test -x "$lab/.venv/bin/python" || { echo 'Narration Lab Python environment is missing.' >&2; return 1; }
  if lsof -nPiTCP:8766 -sTCP:LISTEN >/dev/null; then echo 'Port 8766 is occupied.' >&2; return 1; fi
  nohup "$lab/.venv/bin/python" "$lab/scripts/serve_lab.py" </dev/null >"$state/lab.log" 2>&1 &
  echo "$!" >"$state/lab.pid"
  for ((i=0;i<15;i++)); do lab_health && return; sleep 1; done
  echo "Lab did not become ready. See $state/lab.log." >&2
  return 1
}
stop_lab() {
  if [[ -f $state/lab.pid ]]; then
    read -r pid <"$state/lab.pid"
    if [[ $pid =~ ^[0-9]+$ ]] && [[ $(ps -p "$pid" -o command=) == *"$lab/scripts/serve_lab.py"* ]]; then
      kill "$pid"
    else
      echo 'Saved Lab PID is stale or belongs to a different process.'
    fi
    rm -f "$state/lab.pid"
  else
    echo 'Existing Lab is managed separately.'
  fi
}
start_platform() {
  if platform_health; then
    test -d "$root/output/local/dev-profiles/$profile/running" || { echo 'Another service owns the configured ports.' >&2; return 1; }
    return
  fi
  for port in "$web_port" "$api_port"; do
    if lsof -nPiTCP:"$port" -sTCP:LISTEN >/dev/null; then echo "Port $port is occupied." >&2; return 1; fi
  done
  for file in "$bundle/import.json" "$bundle/tracks.json"; do test -s "$file" || { echo "Missing prepared input $file." >&2; return 1; }; done
  test -d "$base/resources"
  for cmd in go node npm openssl curl; do command -v "$cmd" >/dev/null || { echo "Missing $cmd." >&2; return 1; }; done
  for bin in mysqld mysql mysqladmin; do test -x "${EMA_MYSQL_BIN:-/usr/local/mysql/bin}/$bin" || { echo 'Set EMA_MYSQL_BIN to the MySQL binary directory.' >&2; return 1; }; done
  if [[ ${1:-} == foreground ]]; then
    export EMA_DEV_PROFILE="$profile" EMA_WEB_PORT="$web_port" EMA_API_PORT="$api_port" VITE_EMA_GRADE1_REVIEW=1
    export EMA_ASSETS="$base" EMA_BUNDLE="$bundle/import.json" EMA_NARRATION_MANIFEST="$bundle/tracks.json"
    export EMA_EXPERIMENTAL_NARRATION=1
    exec bash "$root/scripts/dev.sh" start
  fi
  EMA_DEV_PROFILE="$profile" EMA_WEB_PORT="$web_port" EMA_API_PORT="$api_port" VITE_EMA_GRADE1_REVIEW=1 \
    EMA_ASSETS="$base" EMA_BUNDLE="$bundle/import.json" EMA_NARRATION_MANIFEST="$bundle/tracks.json" \
    EMA_EXPERIMENTAL_NARRATION=1 nohup bash "$root/scripts/dev.sh" start </dev/null >"$state/platform.log" 2>&1 &
  local pid=$!
  echo "$pid" >"$state/platform.pid"
  for ((i=0;i<120;i++)); do platform_health && return; kill -0 "$pid" 2>/dev/null || break; sleep 1; done
  echo "Platform failed readiness. See $state/platform.log." >&2
  return 1
}
stop_platform() { EMA_DEV_PROFILE="$profile" bash "$root/scripts/dev.sh" stop && rm -f "$state/platform.pid"; }
case "${1:-status}" in
  start|open)
    start_platform
    if [[ ${2:-} != --without-lab ]]; then check_tts; start_lab; fi
    urls
    if [[ $1 == open ]]; then open "$web/grades/1" "$lab_url/peshawari-review.html"; fi ;;
  foreground) start_lab; urls; start_platform foreground ;;
  import-omnivoice|import-omnivoice-content|validate-omnivoice-content)
    [[ ${EMA_DEMO_MODE:-} == omnivoice ]] || { echo 'OmniVoice review profile required.' >&2; exit 2; }
    platform_health
    profile_state="$root/output/local/dev-profiles/$profile"
    read -r DB_SOCKET <"$profile_state/running/socket"
    test -S "$DB_SOCKET"
    export DB_SOCKET DB_NAME=ema_platform_v2_dev DB_USER=ema_v2
    DB_PASSWORD=$(cat "$profile_state/database-password")
    export DB_PASSWORD EMA_ASSETS="$base"
    unset DB_ADDR
    if [[ $1 != import-omnivoice ]]; then
      candidate="$bundle/next/ready-import.json"
      test -s "$candidate"
      "$(dirname "$DB_SOCKET")/api" content validate "$candidate"
      if [[ $1 == import-omnivoice-content ]]; then
        "$(dirname "$DB_SOCKET")/api" content import "$candidate"
      fi
    else
      "$(dirname "$DB_SOCKET")/api" narration import "$bundle/ps-import.json"
    fi ;;
  stop) stop_platform; stop_lab ;;
  restart) stop_platform; bash "$0" start "${2:-}" ;;
  lab-start) start_lab ;;
  lab-stop) stop_lab ;;
  health) platform_health; lab_health; urls ;;
  db-check)
    read -r socket <"$root/output/local/dev-profiles/$profile/running/socket"
    test -S "$socket"
    "${EMA_MYSQL_BIN:-/usr/local/mysql/bin}/mysql" --no-defaults --socket="$socket" -uroot \
      ema_platform_v2_dev -e 'SELECT c.subject, COUNT(*) AS published_units FROM v2_units u JOIN v2_courses c ON c.id=u.course_id WHERE c.grade=1 AND u.state="published" GROUP BY c.subject ORDER BY c.subject; SELECT n.language, COUNT(*) AS tracks FROM v2_narration a JOIN v2_narrators n ON n.id=a.narrator_id GROUP BY n.language ORDER BY n.language;' ;;

  status) platform_health && echo 'Platform ready' || echo 'Platform unavailable'; lab_health && echo 'Lab ready' || echo 'Lab unavailable'; urls ;;
  logs) for log in "$state/platform.log" "$state/lab.log"; do if [[ -f $log ]]; then tail -n 35 "$log"; fi; done ;;
  *) echo 'Usage: ema-demo.sh start|stop|restart|status|logs|health|db-check|open|foreground|import-omnivoice|import-omnivoice-content|validate-omnivoice-content|lab-start|lab-stop' >&2; exit 2 ;;
esac
