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
unset EMA_TEST_VOICE_FIXTURE EMA_TEST_STUDY EMA_PUBLIC6_PIN EMA_PUBLIC6_POLICY_SHA256 EMA_PRACTICE_PIN
case "${1:-ema3}" in
ema3)
    go build -o "$d/serve" .
    rev=1bb52dec769cf0c5913b7c5187711ee56430fa56
    fixture=preview
    set --
    ;;
ema4)
    go test -c -o "$d/serve" .
    rev=f325cc3bef90eac67f2c380993dae9bef4666870
    fixture=voice
    export EMA_TEST_VOICE_FIXTURE=1
    set -- -test.run='^TestVoiceFixtureServer$' -test.v
    ;;
ema5)
    go build -o "$d/serve" .
    go test -c -o "$d/admission" .
    rev=84d2e6bbb1e38b6b9980dc6665ed42aebce913c9
    fixture=study
    export EMA_TEST_STUDY=1
    set --
    ;;
ema6)
    go build -o "$d/serve" .
    rev=51f4d38d2b64c662b9ad6ca562a62adcc86351e5
    fixture=study
    cp public-fixture.mjs "$d/"
    set --
    ;;
*) exit 2 ;;
esac
mkdir "$d/tests" "$d/tools" "$d/store"
for name in tests/practice-fixture.js tests/$fixture-fixture.js tools/frame-media.mjs; do
    git show "$rev:mobile/$name" > "$d/$name"
done
if test "$fixture" = study; then
    mkdir "$d/src"
    git show "$rev:mobile/src/courseRegistry.json" > "$d/src/courseRegistry.json"
    cmp courseRegistry.json "$d/src/courseRegistry.json"
fi
cd "$d"
printf '{"type":"module"}' > package.json
if test -f public-fixture.mjs; then
    node public-fixture.mjs
    export EMA_PUBLIC6_PIN="$(cat pin)" EMA_PUBLIC6_POLICY_SHA256="$(cat lock)"
else
node --input-type=module <<'JS'
import {signer} from './tests/practice-fixture.js'
import {mkdirSync} from 'node:fs'
import {writeFileSync as write} from 'node:fs'
import {createHash} from 'node:crypto'
const s=signer(), frame=Buffer.alloc(192)
frame.set([255,243,132,196])
function save(dir,f){
mkdirSync(dir,{recursive:true})
const sha256=createHash("sha256").update(f.bytes).digest("hex")
const m=JSON.parse(Buffer.from(f.pack.manifest,"base64url"))
write(dir+"/"+sha256+".ema",f.bytes)
write("pin",s.pin)
write(dir+"/policy.json",JSON.stringify({origins:["capacitor://localhost"],packages:[{
 course:m.course,revision:m.revision,bytes:f.bytes.length,sha256,manifestSha256:f.digest,
 expires:m.files[0].rightsExpiry,review:"synthetic-transport-test"
}]}))
}
const first=Buffer.concat([frame,frame,frame])
if(process.env.EMA_TEST_STUDY==="1"){
 const {studyFixture,orderedFixture}=await import("./tests/study-fixture.js")
 const {gzipSync}=await import("node:zlib")
 const opts={original:"synthetic",pages:[Buffer.alloc(1024*1448),Buffer.alloc(1024*1448,10)]}
 const ordered=mutate=>orderedFixture(s,{...opts,worksheets:0},mutate)
 save("store/ordered",ordered())
 for(const [name,change] of Object.entries({
   sixth:r=>r.tiles.push({en:"Six"}),
   shorter:r=>{r.take=3;r.solution.pop()},
   fifth:r=>{r.take=5;r.solution.push(2)},
   outside:r=>r.solution[0]=5,
   swapped:(_,u)=>u.practice.reverse(),
   missingRound:(_,u)=>u.practice.pop(),
   otherSlot:r=>r.id="other",
   wrongResource:r=>r.resourceId="other",
   wrongPicture:(_,u,a)=>{
     u.study.illustration.id=a[0].resourceId="other"
     a[0].path="pictures/animal-features/other.rgbz"
     for(const row of u.practice) row.resourceId="other"
   },
   otherUnit:(_,u,a,m)=>{
     u.id=m.units[0].id=a[0].unit="other"
     a[0].path="pictures/other/review-illustration.rgbz"
   },
   founderKey:(_,u,a,m)=>m.keyId="founder-ios-v1",
   privateClearance:(_,u,a)=>a[0].clearance="founder-device",
   official:(_,u,a,m)=>m.units[0].forms.push({id:"official"})
 })) save("store/negative/ordered-"+name,ordered((b,a,f,m)=>{
   const u=b.units[0]
   change(u.practice[4],u,a,m)
 }))
 const edge=n=>studyFixture(s,{...opts,units:10,worksheets:7,pages:Array(5).fill(opts.pages[0]),mutate:(book,d,f)=>{
   const hash=b=>createHash("sha256").update(b).digest("hex")
   for(const u of book.units){
     const count=Math.min(n,5)
     const source=hash(JSON.stringify(u.pages.map(p=>[p.id,p.hashes.en])))
     for(let number=1;number<=count;number++){
       d.push({binding:"unit",unit:u.id,locale:"en",page:"",source,original:hash(opts.original),count,number,path:"notes/"+u.id+"/en/"+number+".grayz",mime:"application/vnd.ema.gray-gzip"})
       f.push(gzipSync(opts.pages[0]))
     }
     n-=count
   }
 }})
 save("store",edge(24))
 save("store/negative/over-limit",edge(25))
 for(const [name,mutate] of Object.entries({
 missing:(b,d,f)=>{d.pop();f.pop()},
 duplicate:(b,d,f)=>{d.push(d[0]);f.push(f[0])},
 mismatch:(b,d)=>d[1].page="unknown",
 source:(b,d)=>d[0].source="0".repeat(64),
 original:(b,d)=>d[1].original="1".repeat(64),
 held:(b,d)=>d[0].clearance="held",
 expiry:(b,d)=>d[0].rightsExpiry=1,
 mapping:b=>b.units[0].practice[0].resourceId="unknown",
 langs:b=>b.units[0].study.illustration.alt.ps="test",
 forms:(b,d,f,m)=>m.units[0].forms.push({id:"x"}),
 wrongCourse:(b,d,f,m)=>m.course=b.course="g3-science",
 legacy:(b,d,f,m)=>m.scope="public-practice-media-v4",
 pdf:(b,d)=>d[1].mime="application/pdf",
 svg:(b,d)=>d[0].mime="image/svg+xml",
 raw:(b,d,f)=>f[0]=Buffer.from("<svg/>"),
 short:(b,d,f)=>f[1]=gzipSync(Buffer.alloc(1024)),
 long:(b,d,f)=>f[0]=gzipSync(Buffer.alloc(768*432*3+1)),
 trailing:(b,d,f)=>f[0]=Buffer.concat([f[0],Buffer.from([1])]),
 extra:(b,d)=>d[1].voiceId=null,
 voice:(b,d,f)=>{const page=b.units[0].pages[0];d.push({binding:"lesson",unit:"garden-1",page:"read",voiceId:"qa-one",locale:"en",source:page.hashes.en,path:"speech/garden-1/read/en/qa-one.mp3",mime:"audio/mpeg"});f.push(first)}
 })) save("store/negative/"+name,studyFixture(s,{...opts,mutate}))
 const bad=studyFixture(s,opts);bad.bytes[bad.bytes.length-1]^=1
 save("store/negative/tamper",bad)
 save("store/negative/units",studyFixture(s,{...opts,units:11}))
}else if(process.env.EMA_TEST_VOICE_FIXTURE==="1"){
 const {voiceFixture}=await import("./tests/voice-fixture.js")
 const files=[first,Buffer.concat([first,frame])]
 save("store",voiceFixture(s,files))
 for(const [name,edit] of Object.entries({
 null:a=>a.voiceId=null,missing:a=>delete a.voiceId,
 extra:a=>a.extra=true,locale:a=>{a.locale="ps";a.path="speech/seeds/read/ps/qa-one.mp3"},
 case:a=>a.voiceId="QA-one",path:a=>a.path="speech/seeds/read/en.mp3",
 source:a=>a.source="a".repeat(64),page:a=>{a.page="absent";a.path="speech/seeds/absent/en/qa-one.mp3"},
 course:(a,m)=>m.files[0].voiceId=null,
 duplicate:(a,m)=>Object.assign(m.files[2],{voiceId:a.voiceId,path:a.path}),
 production:a=>{a.voiceId="bella";a.path="speech/seeds/read/en/bella.mp3"}
 }))save("store/negative/"+name,voiceFixture(s,files,m=>edit(m.files[1],m)))
 save("store/negative/reuse",voiceFixture(s,[first,first]))
 save("store/negative/frames",voiceFixture(s,[Buffer.alloc(576),files[1]]))
 const mismatch=voiceFixture(s,files); mismatch.bytes[3]=51
 save("store/negative/scope",mismatch)
 const legacy=voiceFixture(s,[first],m=>{
 m.scope="public-practice-media-v3"
 m.files[1].path="speech/seeds/read/en.mp3";m.files[1].voiceId=null
 })
 save("store/negative/legacy",legacy)
}else{
 const {previewFixture}=await import("./tests/preview-fixture.js")
 save("store",previewFixture(s,"sample",[Buffer.alloc(1024*1448),Buffer.alloc(1024*1448)],first))
}
JS
export EMA_PRACTICE_PIN="$(cat pin)"
fi
if test -n "${EMA_TEST_STUDY:-}"; then
    EMA_PRACTICE_DIR="$d/store" EMA_PRACTICE_PIN="$(cat pin)" ./admission -test.run='^TestStudyFixtures$' -test.v
fi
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
EMA_PRACTICE_DIR="$d/store" EMA_PRACTICE_CERT="$d/cert" EMA_PRACTICE_TLS_KEY="$d/key" ./serve "$@" &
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
const courses=JSON.parse(read("store/policy.json")).packages.map(({review,...entry})=>entry)
assert.deepEqual(JSON.parse(body),{courses})
if(process.env.EMA_PUBLIC6_PIN){
 assert.equal(courses.length,6)
 assert.equal((await request("g1-mathematics.ema"))[0].statusCode,404)
 assert.equal((await request("catalog",{Origin:"https://unknown.invalid"}))[0].statusCode,403)
 assert.equal((await request("catalog",{Origin:"https://localhost"}))[0].headers["access-control-allow-origin"],"https://localhost")
}
for(const expected of courses){
const [part,a]=await request(expected.course+".ema",{Range:"bytes=0-255"})
const [rest,b]=await request(expected.course+".ema",{Range:"bytes=256-","If-Range":part.headers.etag})
assert.equal(part.statusCode,206)
assert.equal(rest.statusCode,206)
assert.equal(Buffer.concat([a,b]).equals(read("store/"+expected.sha256+".ema")),true)
console.log("PASS",expected.course,"revision",expected.revision,"synthetic media, pinned TLS, catalog and exact resumed bytes",expected.bytes)
}
JS
