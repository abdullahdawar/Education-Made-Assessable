// Run from pinned B mobile on a private offline host. Never sign templates.
import assert from 'node:assert/strict'
import {createHash,generateKeyPairSync,sign,verify} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync,realpathSync,statSync,statfsSync} from 'node:fs'
import {resolve,sep} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {createInterface} from 'node:readline/promises'
const [kind,base,output,approvalPath]=process.argv.slice(2)
assert(['simulator','physical'].includes(kind))
assert(process.stdin.isTTY&&process.stdout.isTTY,'Interactive authorization required')
process.umask(0o077)
const read=p=>readFileSync(p)
const digest=b=>createHash('sha256').update(b).digest('hex')
const save=(p,b)=>writeFileSync(p,b,{flag:'wx',mode:0o600})
const host=realpathSync(output)
assert.equal(statSync(host).mode&0o077,0,'Private storage required')
assert(!/CloudStorage|Mobile Documents|Dropbox|OneDrive/i.test(host))
const storage=statfsSync(host)
assert(storage.bavail*storage.bsize>1100000000,'Insufficient private disk')
const approval=JSON.parse(read(approvalPath))
const {device,until,evidenceDigest,record}=approval
assert(approval.target===kind&&approval.scope==='founder-batch-v1'&&record?.trim())
assert(approval.physical===(kind==='physical'))
assert.equal(device,process.env[kind==='physical'?'EMA_PHYSICAL_COMMITMENT':'EMA_SIMULATOR_COMMITMENT'])
assert(/^[a-f0-9]{64}$/.test(device)&&device!=='0'.repeat(64))
assert.equal(evidenceDigest,digest(read(approval.evidencePath)))
assert.equal(evidenceDigest,process.env.EMA_AUTHORIZED_EVIDENCE_SHA256)
assert.equal(approval.rightsExpiry,until)
assert(Number.isSafeInteger(until)&&until>Date.now()/1000&&until<=Date.now()/1000+(kind==='simulator'?3600:604800))
assert(Number.isSafeInteger(approval.authorizedUntil)&&approval.authorizedUntil>=until)
assert(Number.isSafeInteger(approval.authorizedRightsExpiry)&&approval.authorizedRightsExpiry>=until)
const {frameFounder}=await import(pathToFileURL(resolve('tools/frame-media.mjs')))
const {candidates}=await import(pathToFileURL(resolve('src/batch.ts')))
assert.deepEqual(approval.courses,candidates)
const key=generateKeyPairSync('ed25519')
const pin=key.publicKey.export({format:'jwk'}).x
const folder=resolve(host,kind+'-'+pin)
mkdirSync(folder,{mode:0o700})
const proposal=resolve(folder,'proposal')
const auth=resolve(folder,'session.json')
save(auth,JSON.stringify({...approval,pin}))
const result=spawnSync(process.execPath,[fileURLToPath(new URL('ema-batch-materialize.mjs',import.meta.url)),'finalize',base,proposal,auth],{
  env:{...process.env,EMA_SESSION_PUBLIC_PIN:pin},stdio:'inherit'})
assert.equal(result.status,0)
const raw=read(resolve(proposal,'index.unsigned.json'))
const index=JSON.parse(raw)
assert.equal(index.pin,pin)
assert.equal(index.device,device)
assert.equal(index.until,until)
assert.equal(index.attestation,evidenceDigest)
assert.deepEqual(index.entries.map(e=>e.course),candidates)
const indexHash=digest(raw)
const verifyDir=resolve(folder,'independent-B')
console.log('Unsigned session prepared. Independent B comparison required in',verifyDir)
const terminal=createInterface({input:process.stdin,output:process.stdout})
const action=await terminal.question('After independent verification, enter SIGN '+kind+' followed by the exact index SHA256: ')
terminal.close()
assert.equal(action,'SIGN '+kind+' '+indexHash)
assert.deepEqual(read(resolve(verifyDir,'index.unsigned.json')),raw)
const media=[]
for(const e of index.entries){
  const name=e.course
  const body=read(resolve(proposal,name,'course.json'))
  const manifest=read(resolve(proposal,name,'manifest.unsigned.json'))
  assert.equal(digest(body),e.book)
  assert.equal(digest(manifest),e.manifest)
  assert.deepEqual(read(resolve(verifyDir,name,'course.json')),body)
  assert.deepEqual(read(resolve(verifyDir,name,'manifest.unsigned.json')),manifest)
  const plan=read(resolve(base,name,'plan.json'))
  assert.equal(digest(plan),e.plan)
  const items=JSON.parse(plan).media
  const files=JSON.parse(manifest).files.slice(1)
  assert.equal(items.length,e.count)
  assert.equal(files.length,e.count)
  for(const [i,item] of items.entries()){
    const path=realpathSync(resolve(base,name,item.file))
    assert(path.startsWith(realpathSync(resolve(base,name))+sep))
    const b=read(path)
    assert.equal(digest(b),files[i].sha256)
    assert.equal(b.length,files[i].bytes)
  }
  media.push({name,body,manifest,items})
}
assert.equal(media.reduce((n,r)=>n+r.items.length,0),6230)
assert(Date.now()/1000<until)
const signed=resolve(folder,'controlled-files')
mkdirSync(signed,{mode:0o700})
function signature(bytes){
  const sig=sign(null,bytes,key.privateKey)
  assert(verify(null,bytes,key.publicKey,sig))
  return sig.toString('base64url')
}
let total=0
for(const {name,body,manifest,items} of media){
  assert(Date.now()/1000<until)
  const files=items.map(item=>read(resolve(base,name,item.file)))
  const frame=frameFounder({manifest:manifest.toString('base64url'),course:body.toString('base64url'),signature:signature(manifest)},files)
  assert(frame.length<=66<<20)
  const path=resolve(signed,name+'.ema')
  save(path,frame)
  assert.equal(digest(read(path)),digest(frame))
  total+=frame.length
}
assert.equal(total,543696919)
assert(Date.now()/1000<until)
save(resolve(folder,'index.signature'),signature(raw))
console.log('Private session complete. Retire the isolated build and delete controlled transfer copies after import.')
