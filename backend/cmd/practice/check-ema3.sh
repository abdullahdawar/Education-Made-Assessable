#!/bin/sh
# Pinned B interoperability check, synthetic and loopback only.
set -eu
umask 077
cd "$(dirname "$0")"
root=$(git rev-parse --show-toplevel)
mkdir -p "$root/output/local"
d=$(mktemp -d "$root/output/local/ema3.XXXXXX")
pid=
cleanup(){
    if test -n "$pid"; then kill "$pid" 2>/dev/null || :; wait "$pid" 2>/dev/null || :; fi
    rm -rf "$d"
}
trap cleanup EXIT
trap 'exit 1' INT TERM
go build -o "$d/serve" .
rev=1bb52dec769cf0c5913b7c5187711ee56430fa56
mkdir "$d/tests" "$d/tools" "$d/store"
for name in tests/practice-fixture.js tests/preview-fixture.js tools/frame-media.mjs; do
    git show "$rev:mobile/$name" > "$d/$name"
done
cd "$d"
printf '{"type":"module"}' > package.json
node --input-type=module <<'JS'
import {signer} from './tests/practice-fixture.js'
import {previewFixture} from './tests/preview-fixture.js'
import {writeFileSync as write} from 'node:fs'
import {createHash} from 'node:crypto'
const s=signer(), frame=Buffer.alloc(192)
frame.set([255,243,132,196])
const f=previewFixture(s,"sample",[Buffer.alloc(1024*1448),Buffer.alloc(1024*1448)],Buffer.concat([frame,frame,frame]))
const sha256=createHash("sha256").update(f.bytes).digest("hex")
const m=JSON.parse(Buffer.from(f.pack.manifest,"base64url"))
write("store/"+sha256+".ema",f.bytes)
write("pin",s.pin)
write("store/policy.json",JSON.stringify({origins:["capacitor://localhost"],packages:[{
 course:m.course,revision:m.revision,bytes:f.bytes.length,sha256,manifestSha256:f.digest,
 expires:m.files[0].rightsExpiry,review:"synthetic-transport-test"
}]}))
JS
cat > config <<'CONF'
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
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -config config -keyout key -out cert 2>tls.log
EMA_PRACTICE_DIR="$d/store" EMA_PRACTICE_PIN="$(cat pin)" EMA_PRACTICE_CERT="$d/cert" EMA_PRACTICE_TLS_KEY="$d/key" ./serve &
pid=$!
node --input-type=module <<'JS'
import {readFileSync as read} from "node:fs"
import {get} from "node:https"
import assert from "node:assert/strict"
import {setTimeout as wait} from "node:timers/promises"
const ca=read("cert")
const request=(path,headers={})=>new Promise((resolve,reject)=>{
 get("https://127.0.0.1:8494/practice/v1/"+path,{ca,headers,agent:false},res=>{
 const data=[]
 res.on("data",b=>data.push(b)).on("error",reject).on("end",()=>resolve([res,Buffer.concat(data)]))
 }).on("error",reject)
})
let result
for(let i=0;i<30;i++){
 try{result=await request("catalog");break}catch(e){if(e.code!=="ECONNREFUSED")throw e;await wait(100)}
}
const [response,body]=result
assert.equal(response.statusCode,200)
const {review,...expected}=JSON.parse(read("store/policy.json")).packages[0]
assert.deepEqual(JSON.parse(body),{courses:[expected]})
const [part,a]=await request(expected.course+".ema",{Range:"bytes=0-255"})
const [rest,b]=await request(expected.course+".ema",{Range:"bytes=256-","If-Range":part.headers.etag})
assert.equal(part.statusCode,206)
assert.equal(rest.statusCode,206)
assert.equal(Buffer.concat([a,b]).equals(read("store/"+expected.sha256+".ema")),true)
console.log("PASS B EMA3 fixture, two synthetic pages, structural frames, pinned TLS, catalog and exact resumed bytes",expected.bytes)
JS
