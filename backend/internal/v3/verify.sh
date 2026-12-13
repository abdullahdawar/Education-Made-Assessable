#!/bin/sh
# Run from this directory in a clean registered worktree. Never use a global DSN.
set -eu
cd "$(dirname "$0")"
root="$(git rev-parse --show-toplevel)"
dir="$root/output/local/v3"
umask 077
mkdir -p "$root/output/local"
mkdir "$dir" || { echo "Reserved output directory already exists. Use a clean worktree." >&2; exit 1; }
sock="$dir/test.sock"
mysqld --no-defaults --initialize-insecure --datadir="$dir/db" >"$dir/init.log" 2>&1
mysqld --no-defaults --datadir="$dir/db" --skip-networking --mysqlx=OFF --socket="$sock" --pid-file="$dir/test.pid" --log-error="$dir/server.log" --daemonize
trap 'mysqladmin --no-defaults -uroot -S "$sock" shutdown' EXIT
mysql --no-defaults -uroot -S "$sock" -e 'CREATE DATABASE ema_v3_backend_test CHARACTER SET utf8mb4 COLLATE utf8mb4_bin'
cd "$root/backend"
export EMA_TEST_DB=0 EMA_V2_DISPOSABLE_TEST=0
EMA_V3_TEST=0 go test -count=1 ./...
go vet ./...
EMA_V3_TEST=1 go test -count=1 -v ./internal/v3
EMA_V3_TEST=1 go test -race -count=1 ./...
