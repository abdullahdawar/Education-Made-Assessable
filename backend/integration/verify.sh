#!/bin/sh
# Test-only bootstrap. Never connect through a default client profile.
set -eu
umask 077
cd "$(dirname "$0")/../.."
root="$PWD"
dir="$root/output/local/int"
mkdir -p "$dir"
if lsof -nPiTCP:8493 -sTCP:LISTEN >/dev/null; then
  echo 'Port 8493 is occupied' >&2
  exit 1
fi
if [ ! -d "$dir/db" ]; then
  mysqld --no-defaults --initialize-insecure --datadir="$dir/db" >"$dir/init.log" 2>&1
  touch "$dir/.integration-instance"
fi
if [ ! -f "$dir/.integration-instance" ]; then
  echo 'Unmarked database. Refusing to start a different instance.' >&2
  exit 1
fi
if [ ! -S "$dir/test.sock" ]; then
  mysqld --no-defaults --datadir="$dir/db" --innodb-buffer-pool-size=64M --skip-networking --mysqlx=OFF --socket="$dir/test.sock" --pid-file="$dir/test.pid" --log-error="$dir/server.log" --daemonize
  trap 'mysqladmin --no-defaults -uroot -S "$dir/test.sock" shutdown' EXIT
fi
actual=$(mysql --no-defaults -uroot -S "$dir/test.sock" -Nse "SELECT @@datadir")
[ "${actual%/}" = "$dir/db" ] || exit 1
mysql --no-defaults -uroot -S "$dir/test.sock" -e 'CREATE DATABASE IF NOT EXISTS ema_v3_backend_test CHARACTER SET utf8mb4 COLLATE utf8mb4_bin'
cd backend
EMA_INTEGRATED=1 GOMAXPROCS=2 go test -count=1 -v ./integration
