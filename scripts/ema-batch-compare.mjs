// Run separately from B mobile against B's independently verified snapshot.
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
const [base,folder]=process.argv.slice(2)
const read=(...names)=>readFileSync(resolve(...names))
const sha=b=>createHash('sha256').update(b).digest('hex')
const {project,describe,recompute}=await import(pathToFileURL(resolve('tools/batch-plan.mjs')))
const {readPractice}=await import(pathToFileURL(resolve('tools/batch-practice.mjs')))
const {device,until,pin,rightsExpiry,evidenceDigest}=JSON.parse(read(folder,'session.json'))
const session={device,until,pin,rightsExpiry,attestation:evidenceDigest}
assert.equal(rightsExpiry,until)
const {raw,digest}=await recompute(base,session)
assert.deepEqual(raw,read(folder,'proposal/index.unsigned.json'))
const entries=JSON.parse(raw).entries
assert.equal(entries.length,33)
const review=readPractice(base)
const verified=[]
for(const e of entries){
  const course=e.course
  const plan=read(base,course,'plan.json')
  const book=course==='g2-science'?JSON.parse(read(base,'../ema5-g2-science/draft.json')).book:JSON.parse(read(base,course,'reading.json'))
  const data=JSON.parse(plan)
  project(book,data,review)
  const result=describe(book,data,sha(plan),session)
  assert.deepEqual(result.entry,e)
  assert.deepEqual(result.body,read(folder,'proposal',course,'course.json'))
  assert.deepEqual(result.raw,read(folder,'proposal',course,'manifest.unsigned.json'))
  verified.push({course,body:result.body,manifest:result.raw})
}
process.umask(0o077)
const out=resolve(folder,'independent-B')
mkdirSync(out,{mode:0o700})
for(const {course,body,manifest} of verified){
  mkdirSync(resolve(out,course),{mode:0o700})
  writeFileSync(resolve(out,course,'course.json'),body,{flag:'wx'})
  writeFileSync(resolve(out,course,'manifest.unsigned.json'),manifest,{flag:'wx'})
}
writeFileSync(resolve(out,'index.unsigned.json'),raw,{flag:'wx'})
console.log('Independent index SHA256',digest)
