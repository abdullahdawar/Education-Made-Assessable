#!/bin/sh
# Run from this directory in a clean registered worktree. Never use a global DSN.
set -eu
cd "$(dirname "$0")"
root="$(git rev-parse --show-toplevel)"

umask 077
mkdir -p "$root/output/local"
dir=$(mktemp -d "$root/output/local/v3.XXXXXX")
export EMA_V3_DIR="${dir##*/}"
echo "Synthetic instance $EMA_V3_DIR"
cd "$dir"
sock="$dir/s"
mysqld --no-defaults --initialize-insecure --datadir="$dir/db" >"$dir/init.log" 2>&1
mysqld --no-defaults --innodb-buffer-pool-size=64M --datadir="$dir/db" --skip-networking --mysqlx=OFF --socket="$sock" --pid-file="$dir/test.pid" --log-error="$dir/server.log" --daemonize
trap 'mysqladmin --no-defaults -uroot -S "$sock" shutdown' EXIT
mysql --no-defaults -uroot -S "$sock" -e 'CREATE DATABASE ema_v3_backend_test CHARACTER SET utf8mb4 COLLATE utf8mb4_bin'
cd "$root/backend"
export EMA_TEST_DB=0 EMA_V2_DISPOSABLE_TEST=0
if [ "${EMA_V3_DEVICE_DRILL:-}" = 1 ]; then
    EMA_V3_TEST=1 go test -count=1 -v -run '^Test(OfflineRestore|RecoveryAfterRestart)$' ./internal/v3
    mysql --no-defaults -uroot -S "$sock" ema_v3_backend_test < internal/v3/migrations/001_backend.sql
    EMA_V3_TEST=1 go test -count=1 -v -run '^TestDeviceService$' ./cmd/v3
    exit 0
fi
if [ -n "${EMA_V3_SUSTAINED_USERS:-}" ]; then
    test -z "${EMA_V3_PACED_USERS:-}"
    EMA_V3_TEST=1 go test -timeout 18m -count=1 -v -run '^TestSustainedLocal$' ./internal/v3
    exit 0
fi
if [ -n "${EMA_V3_PACED_USERS:-}" ]; then
    EMA_V3_TEST=1 go test -timeout 90s -count=1 -v -run '^TestPacedSmoke$' ./internal/v3
    exit 0
fi
EMA_V3_TEST=0 go test -count=1 ./...
go vet ./...
EMA_V3_TEST=1 go test -count=1 -v -run "^TestCountingHold$" ./cmd/api
EMA_V3_TEST=1 go test -count=1 -v ./internal/v3
EMA_V3_TEST=1 go test -race -count=1 ./...
