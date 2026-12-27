#!/bin/sh
# Run in mobile. Only the child Node client trusts this disposable cert.
set -eu
umask 077
mkdir -p ../output/local
d=$(mktemp -d "$PWD/../output/local/transfer.XXXXXX")
trap 'rm -f "$d/key"' EXIT
echo "$d"
mkdir "$d/store"
rev=26bb4c31c2c0bee34fc11fdb50b2d6b5bbccd4a4
for file in main snapshot voices; do
  git show "$rev:backend/cmd/practice/$file.go" > "$d/$file.go"
done
go build -o "$d/serve" "$d/main.go" "$d/snapshot.go" "$d/voices.go"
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
