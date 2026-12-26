#!/bin/sh
# Single-host private rehearsal. No external target parameters.
set -eu
umask 077
unset MYSQL_HOST MYSQL_TCP_PORT MYSQL_UNIX_PORT MYSQL_PWD MYSQL_TEST_LOGIN_FILE
cd "$(dirname "$0")"
root=$(git rev-parse --show-toplevel)
mkdir -p "$root/output/local"
dir=$(mktemp -d "$root/output/local/dr.XXXXXX")
echo "Disposable pair ${dir##*/}"
cleanup() {
    for side in a b; do
        f="$dir/$side/client.cnf"
        if test -f "$f" && test -S "$dir/$side/s"; then
            mysqladmin --defaults-file="$f" --no-login-paths shutdown || mysqladmin --no-defaults --no-login-paths --protocol=SOCKET -uroot -S "$dir/$side/s" shutdown || :
        fi
    done
    if test ! -S "$dir/a/s" && test ! -S "$dir/b/s" && test ! -f "$dir/a/db.pid" && test ! -f "$dir/b/db.pid"; then
        rm -rf "$dir"
    else
        echo "Check disposable instance cleanup" >&2
        exit 1
    fi
}
trap cleanup EXIT
trap 'exit 1' INT TERM
go build -o "$dir/service" .
cd "$dir"
cat > tls.cnf <<'CONF'
[req]
distinguished_name=dn
prompt=no
[dn]
CN=fixture
[ca]
basicConstraints=critical,CA:TRUE
keyUsage=critical,keyCertSign,cRLSign
[leaf]
basicConstraints=critical,CA:FALSE
subjectAltName=IP:127.0.0.1
extendedKeyUsage=serverAuth
CONF
openssl req -new -x509 -nodes -newkey rsa:2048 -config tls.cnf -extensions ca -days 1 -keyout ca.key -out ca.pem 2>tls.log
for side in a b api; do
    openssl req -new -nodes -newkey rsa:2048 -config tls.cnf -subj "/CN=$side" -keyout "$side.key" -out "$side.csr" 2>>tls.log
    openssl x509 -req -in "$side.csr" -CA ca.pem -CAkey ca.key -CAcreateserial -days 1 -extfile tls.cnf -extensions leaf -out "$side.pem" 2>>tls.log
done
rm ca.key
for side in a b; do
    path="$dir/$side"
    mkdir "$path"
    pass=$(openssl rand -hex 24)
    printf '[client]\nuser=root\npassword=%s\nsocket="%s/s"\nprotocol=SOCKET\n' "$pass" "$path" > "$path/client.cnf"
    mysqld --no-defaults --initialize-insecure --datadir="$path/db" >"$path/init.log" 2>&1
    start_db() {
        mysqld --no-defaults --datadir="$path/db" --socket="$path/s" --mysqlx=OFF --innodb-buffer-pool-size=64M --log-error="$path/server.log" --pid-file="$path/db.pid" "$@" --daemonize
    }
    start_db --skip-networking
    printf "ALTER USER 'root'@'localhost' IDENTIFIED BY '%s'; CREATE DATABASE ema_v3_test CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;\n" "$pass" | mysql --no-defaults --no-login-paths --protocol=SOCKET -uroot -S "$path/s" 2>"$path/setup.log"
    unset pass
    mysqladmin --defaults-file="$path/client.cnf" --no-login-paths shutdown
    port=$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])')
    start_db --bind-address=127.0.0.1 --skip-name-resolve --port="$port" --require-secure-transport=ON --ssl-ca="$dir/ca.pem" --ssl-cert="$dir/$side.pem" --ssl-key="$dir/$side.key"
done
mysql --defaults-file="$dir/a/client.cnf" --no-login-paths ema_v3_test < "$root/backend/internal/v3/migrations/001_backend.sql"
cd "$root/backend/cmd/v3"
EMA_PAIR_DIR="${dir##*/}" go test -count=1 -timeout 90s -run '^TestIndependentRecovery$' -v .
