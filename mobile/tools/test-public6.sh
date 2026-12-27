#!/bin/sh
# From mobile. Only test copies receive ephemeral pins. No changes to trust stores.
set -eu
umask 077
mkdir -p ../output/local
d=$(mktemp -d "$PWD/../output/local/public6.XXXXXXXX")
echo "$d"
root=$(git rev-parse --show-toplevel)
commit=31675ba6bed14148377c1b0ecb9199857a24e8d9
git -C "$root" archive "$commit" backend/go.mod backend/go.sum backend/cmd/practice | tar -x -C "$d"
cp -R src tools tests package.json package-lock.json tsconfig.json vite.config.js index.html "$d/"
ln -s "$PWD/node_modules" "$d/node_modules"
cd "$d"
cmp backend/cmd/practice/courseRegistry.json src/courseRegistry.json
(cd backend && go build -o ../serve ./cmd/practice)
cp backend/cmd/practice/public-fixture.mjs .
mkdir store
node public-fixture.mjs
cat >tls.cnf <<'CONF'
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
trap 'rm -f "$d/key"' EXIT
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -config tls.cnf -keyout key -out cert 2>tls.log
node --experimental-strip-types tools/test-public6.mjs
