// Copied into a disposable work area beside B's pinned synthetic generators.
import { signer } from "./tests/practice-fixture.js";
import { studyFixture } from "./tests/study-fixture.js";
import { createHash } from "node:crypto";
import { readFileSync as read, writeFileSync as write } from "node:fs";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";

const hash = b => createHash("sha256").update(b).digest("hex");
const key = signer();
const origin = "https://localhost";
function offer(course, edit = () => {}, revision = 2) {
  const { bytes, digest } = studyFixture(key, {
    original: "synthetic",
    pages: [Buffer.alloc(1024 * 1448)],
    revision,
    mutate(book, assets, files, m) {
      book.course = m.course = course;
      m.keyId = "public-practice-v6";
      m.scope = "public-practice-media-v6";
      edit(book, assets, m);
    },
    encode(pack, files) {
      const header = Buffer.from(JSON.stringify(pack));
      const prefix = Buffer.alloc(8);
      prefix.write("EMA6");
      prefix.writeUInt32BE(header.length, 4);
      return Buffer.concat([prefix, header, ...files]);
    }
  });
  const sha256 = hash(bytes);
  write("store/" + sha256 + ".ema", bytes);
  return {course, revision, bytes: bytes.length, sha256, manifestSha256: digest,
    expires: Math.floor(Date.now()/1000) + 300*86400, review: "synthetic-only"};
}
function policy(packages, origins = [origin]) {
  const data = JSON.stringify({origins, packages});
  write("store/policy.json", data);
  return hash(data);
}
const courses = Array.from({length:6}, (_,i) => offer("g"+(i+1)+"-science"));
const a = courses[0];
const approved = policy(courses);
let cases = 0;
function reject(name, overrides = {}) {
  const result = spawnSync("./serve", [], {timeout:3000, encoding:"utf8", env:{
    EMA_PRACTICE_DIR:"store", EMA_PUBLIC6_PIN:key.pin,
    EMA_PUBLIC6_POLICY_SHA256:approved, ...overrides
  }});
  // Require admission failure, not a later TLS startup error.
  assert.equal(result.status, 1, name);
  assert.match(result.stderr, /practice release rejected/, name);
  cases++;
}
reject("legacy", {EMA_PUBLIC6_PIN:"",EMA_PUBLIC6_POLICY_SHA256:"",EMA_PRACTICE_PIN:key.pin});
reject("mixed", {EMA_PRACTICE_PIN:key.pin});
reject("missing lock", {EMA_PUBLIC6_POLICY_SHA256:""});
reject("wrong key", {EMA_PUBLIC6_PIN:signer().pin});
policy([offer(a.course,undefined,1)]);
reject("older signed policy");
// Re-pin the mutated artifact so failures exercise inner checks.
function altered(edit) {
  const b=read("store/"+a.sha256+".ema");
  edit(b);
  const sha256=hash(b);
  write("store/"+sha256+".ema",b);
  return {...a,sha256};
}
const negative = {
  tamper:[altered(b=>b[b.length-1]^=1)],
  signature:[altered(b=>{
    const marker=Buffer.from('"signature":"');
    const pos=b.indexOf(marker);
    assert(pos>0);
    b[pos+marker.length]=33;
  })],
  wrongMagic:[altered(b=>b[3]=53)],
  contaminated:[a,offer("g3-islamiyat")],
  empty:[], duplicate:[a,a], missingReview:[{...a,review:""}],
  course:[{...a,course:"g4-english"}], revision:[{...a,revision:3}],
  digest:[{...a,manifestSha256:courses[1].manifestSha256}],
  held:[offer("g4-islamiyat")], unknown:[offer("g1-cs")],h1:[offer("g1-mathematics")],
  expired:[{...a,expires:1}],
  wrongBook:[offer(a.course,b=>b.course="g3-science")],
  wrongRevision:[offer(a.course,b=>b.revision++)],
  wrongScope:[offer(a.course,(b,d,m)=>m.scope="public-practice-media-v5")],
  wrongKeyId:[offer(a.course,(b,d,m)=>m.keyId="pilot")],
  unbound:[offer(a.course,(b,d)=>d[0].source="0".repeat(64))],
  official:[offer(a.course,(b,d,m)=>m.units[0].forms.push({id:"official"}))],
  denied:[offer(a.course,(b,d)=>d[0].clearance="unreviewed")],
};
for (const [name,entries] of Object.entries(negative))
  reject(name,{EMA_PUBLIC6_POLICY_SHA256:policy(entries)});
reject("origin",{EMA_PUBLIC6_POLICY_SHA256:policy([a],["*"])});
assert.equal(policy(courses),approved);
write("pin",key.pin);
write("lock",approved);
console.log("PASS compiled EMA6 admission negatives",cases);
