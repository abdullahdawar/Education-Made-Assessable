#!/bin/sh
# Run in mobile. Only the child Node client trusts this disposable cert.
set -eu
umask 077
mkdir -p ../output/local
d=$(mktemp -d "$PWD/../output/local/transfer.XXXXXX")
trap 'rm -f "$d/key"' EXIT
echo "$d"
mkdir "$d/store"
rev=2e6ee05bc24110d7c1d0f71073f02c59c2865684
git show "$rev:backend/cmd/practice/main.go" > "$d/main.go"
go build -o "$d/serve" "$d/main.go"
cat > "$d/config" <<'CONF'
[req]
distinguished_name=dn
prompt=no
x509_extensions=local
[dn]
CN=127.0.0.1
[local]
subjectAltName=IP:127.0.0.1
basicConstraints=critical,CA:TRUE
CONF
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -config "$d/config" -keyout "$d/key" -out "$d/cert" 2>"$d/tls.log"
NODE_EXTRA_CA_CERTS="$d/cert" node tools/test-download.mjs "$d"
