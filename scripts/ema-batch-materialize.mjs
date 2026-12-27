// Offline only. No private key, signing, framing or network interface.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,mkdirSync,writeFileSync,realpathSync,existsSync} from 'node:fs'
import {resolve,sep} from 'node:path'
import {pathToFileURL} from 'node:url'
const [mode,source,target,authorization]=process.argv.slice(2)
assert(['template','finalize'].includes(mode))
const base=realpathSync(source)
const out=resolve(target)
const mobile=process.cwd()
const sha=b=>createHash('sha256').update(b).digest('hex')
const bytes=value=>Buffer.from(JSON.stringify(value))
const read=(...names)=>readFileSync(resolve(base,...names))
const save=(name,b)=>writeFileSync(resolve(out,name),b,{flag:'wx',mode:0o600})
const {project,describe,recompute,inspect}=await import(pathToFileURL(resolve(mobile,'tools/batch-plan.mjs')))
const {readPractice}=await import(pathToFileURL(resolve(mobile,'tools/batch-practice.mjs')))
const review=readPractice(base)
assert.equal(sha(read('practice-review.json')),'0cd18e20bca390da2142712b53bc944c636dfa33432779e6d0eea9436b47a7eb')
const {candidates,evidence}=await import(pathToFileURL(resolve(mobile,'src/batch.ts')))
assert.equal(candidates.length,33)
assert.deepEqual(Object.keys(JSON.parse(read('verified.json'))).sort(),candidates)
assert.equal(sha(readFileSync('src/courseRegistry.json')),'05d2d16bc95c1965b82738b88452420d044de06141dc2e95efa5e24db2229164')
assert(!existsSync(out))
let session
if(mode==='template'){
  // Non-admissible, width-only sentinels. Neither a timestamp nor a credential.
  session={device:'!'.repeat(64),pin:'!'.repeat(43),attestation:'!'.repeat(64),until:-999999999,rightsExpiry:-999999999}
}else{
  const approval=JSON.parse(readFileSync(authorization))
  assert(approval.target==='physical'&&approval.physical===true||approval.target==='simulator'&&approval.physical===false)
  assert(approval.scope==='founder-batch-v1' && approval.record?.trim())
  assert.deepEqual(approval.courses,candidates)
  const {device,pin,until,rightsExpiry}=approval
  assert.equal(device,process.env[approval.physical?'EMA_PHYSICAL_COMMITMENT':'EMA_SIMULATOR_COMMITMENT'])
  if(!approval.physical) assert(until<=Date.now()/1000+3600)
  assert.equal(pin,process.env.EMA_SESSION_PUBLIC_PIN)
  assert.equal(approval.evidenceDigest,sha(readFileSync(approval.evidencePath)))
  assert.equal(approval.evidenceDigest,process.env.EMA_AUTHORIZED_EVIDENCE_SHA256)
  assert(Number.isSafeInteger(approval.authorizedUntil)&&approval.authorizedUntil>=until)
  assert(Number.isSafeInteger(approval.authorizedRightsExpiry)&&approval.authorizedRightsExpiry>=rightsExpiry)
  assert(Number.isSafeInteger(rightsExpiry)&&rightsExpiry===until&&until>Date.now()/1000&&until<=Date.now()/1000+604800,'Insufficient rights term')
  session={device,pin,until,rightsExpiry,attestation:approval.evidenceDigest}
}
const entries=[],drafts=[],sources=[]
const totals={assets:0,voiceGaps:0,textGaps:0,media:0,raw:0,frames:0,rounds:0,practiceUnits:0,practiceCourses:0}
const inventory=JSON.parse(read('../unified-classroom/narration-inventory.json'))
const units=JSON.parse(read('../unified-classroom/import.json')).units
const originals=new Map(inventory.tracks.map(t=>[t.audioHash,t]))
const resourceMap=new Map()
for(const u of units){
  const course='g'+u.grade+'-'+u.subject
  if(!candidates.includes(course)) continue
  for(const r of u.resources) resourceMap.set([course,u.slug,r.id].join('/'),r)
}
for(const course of candidates){
  const input=read(course,'plan.json')
  const plan=JSON.parse(input)
  const book=course==='g2-science'?JSON.parse(read('../ema5-g2-science/draft.json')).book:JSON.parse(read(course,'reading.json'))
  project(book,plan,review)
  const {entry,body,raw,assets,sizes}=describe(book,plan,sha(input),session)
  assert.equal(entry.book,sha(body))
  assert.equal(entry.manifest,sha(raw))
  assert.equal(assets.length,plan.media.length)
  const ev=evidence(book,assets)
  const practice=book.units.filter(u=>u.practice?.length)
  totals.practiceCourses+=Number(practice.length>0)
  totals.practiceUnits+=practice.length
  totals.rounds+=practice.reduce((n,u)=>n+u.practice.length,0)
  const rounds=practice.flatMap(u=>u.practice.map(r=>[u.id,r.id,sha(bytes(r))]))
  for(const gap of ev.gaps) totals[gap[3]==='text'?'textGaps':'voiceGaps']++
  const seen=new Set()
  for(const [i,a] of assets.entries()){
    const m=plan.media[i]
    const file=realpathSync(resolve(base,course,m.file))
    assert(file.startsWith(resolve(base,course)+sep))
    const data=readFileSync(file)
    assert.equal(data.length,a.bytes)
    assert.equal(sha(data),a.sha256)
    assert(!seen.has(a.path))
    seen.add(a.path)
    if(m.binding==='lesson'){
      const track=originals.get(m.original)
      assert(track&&track.grade===Number(course[1])&&'g'+track.grade+'-'+track.subject===course)
      assert(track.unit===m.unit&&track.language===m.locale&&track.lesson===m.page&&track.sourceHash===m.source)
      assert(track.distribution==='private-review'&&track.narrator===m.narrator)
      assert.equal(m.voiceId,track.voice.startsWith('omnivoice-pbu')?'omnivoice-peshawari':track.voice)
      assert(['adam','bella','omnivoice-peshawari'].includes(m.voiceId))
      const original=read('../unified-classroom',track.path)
      assert.equal(sha(original),m.original)
      assert(original.equals(data)||original.subarray(44).equals(data))
    }else{
      const r=resourceMap.get([course,m.unit,m.resourceId].join('/'))
      assert(r&&r.kind===(m.binding==='activity'?'illustration':m.binding))
      assert.equal(sha(read('../unified-classroom',r.path)),m.original)
      if(m.locale) assert.equal(r.language,m.locale)
    }
    totals.media+=data.length
  }
  totals.assets+=assets.length
  totals.frames+=sizes.frame
  totals.raw+=sizes.raw
  entries.push(entry)
  drafts.push({course,body,raw})
  sources.push({course,sizes,rounds,...ev,orderedMedia:plan.media.map(x=>x.file)})
}
assert.equal(totals.rounds,1862)
assert.equal(totals.practiceUnits,276)
assert.equal(totals.practiceCourses,30)
assert.equal(totals.assets,6230)
assert.equal(totals.textGaps,19)
assert.equal(totals.voiceGaps,86)
assert.equal(totals.media,536290250)
const {device,until,pin,attestation}=session
const index=bytes({version:1,device,until,pin,attestation,entries})
assert(index.length<=32768)
if(mode==='finalize'){
  const check=await recompute(base,session)
  assert.deepEqual(check.raw,index)
  assert.equal(check.digest,sha(index))
}else{
  // Width-only validation in memory, never retained as a proposal or used for signing.
  const now=Math.floor(Date.now()/1000)
  const checked=await inspect(base,{device:'0'.repeat(64),attestation:'0'.repeat(64),until:now+3600,rightsExpiry:now+3600})
  assert.equal(totals.frames,543696919)
  assert.deepEqual(checked.map(({manifest,assets,voices,...rest})=>rest),entries.map(({manifest,assets,voices,...rest})=>rest))
}
process.umask(0o077)
mkdirSync(out,{mode:0o700})
for(const {course,body,raw} of drafts){
  mkdirSync(resolve(out,course),{mode:0o700})
  save(course+'/course.json',body)
  save(course+(mode==='template'?'/manifest.invalid.json':'/manifest.unsigned.json'),raw)
}
save(mode==='template'?'index.invalid.json':'index.unsigned.json',index)
save('evidence.json',bytes({mode,totals,sources,indexDigest:sha(index)}))
console.log(JSON.stringify({mode,totals,indexDigest:sha(index)}))
