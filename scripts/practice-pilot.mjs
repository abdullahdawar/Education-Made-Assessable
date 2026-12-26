import {createHash,verify} from 'node:crypto'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const hash=b=>createHash('sha256').update(b).digest('hex')
const root=pathToFileURL(resolve(process.argv[2])+'/').href
const {frame}=await import(root+'tools/frame-media.mjs')
const {lessonPDF}=await import(root+'src/practiceMedia.ts')
const {signer}=await import(root+'tests/practice-fixture.js')
const pilot=signer()
const body='Look at the seeds.'
const wav=Buffer.alloc(16044)
wav.write('RIFF')
wav.writeUInt32LE(wav.length-8,4)
wav.write('WAVEfmt ',8)
wav.writeUInt32LE(16,16)
wav.writeUInt16LE(1,20)
wav.writeUInt16LE(1,22)
wav.writeUInt32LE(8000,24)
wav.writeUInt32LE(16000,28)
wav.writeUInt16LE(2,32)
wav.writeUInt16LE(16,34)
wav.write('data',36)
wav.writeUInt32LE(16000,40)
const files=[Buffer.from(lessonPDF(body)),wav]
const allowed=files.map(hash)
function prepare(input){
  assert.deepEqual(input.map(hash),allowed)
  const {pack,digest}=pilot.make(3,(book,m)=>{
    m.scope='public-practice-media-v2'
    assert.equal(book.units[0].pages[0].body.en,body)
    for(const [i,b] of input.entries()){
      assert.ok(b.length<=2097152)
      m.files.push({unit:'seeds',page:'read',locale:'en',source:hash(body),
        clearance:'public-practice',path:'media/seeds/read/en.'+(i?'wav':'pdf'),
        mime:i?'audio/wav':'application/pdf',bytes:b.length,sha256:hash(b),
        rightsExpiry:m.files[0].rightsExpiry})
    }
  })
  return {bytes:frame(pack,input),digest}
}
const {bytes,digest}=prepare(files)
function check(data){
  assert.equal(data.subarray(0,4).toString(),'EMA2')
  const offset=8+data.readUInt32BE(4)
  const p=JSON.parse(data.subarray(8,offset))
  const raw=Buffer.from(p.manifest,'base64url')
  assert.equal(hash(raw),digest)
  assert.ok(verify(null,raw,{format:'jwk',key:{kty:'OKP',crv:'Ed25519',x:pilot.pin}},Buffer.from(p.signature,'base64url')))
  const m=JSON.parse(raw)
  assert.equal(m.scope,'public-practice-media-v2')
  assert.equal(m.files.length,3)
  assert.equal(hash(Buffer.from(p.course,'base64url')),m.files[0].sha256)
  let pos=offset
  for(const [i,a] of m.files.slice(1).entries()){
    assert.equal(a.source,hash(body))
    assert.equal(a.sha256,allowed[i])
    assert.equal(hash(data.subarray(pos,pos+a.bytes)),a.sha256)
    pos+=a.bytes
  }
  assert.equal(pos,data.length)
}
check(bytes)
assert.throws(()=>prepare([files[0],Buffer.alloc(44)]))
for(const i of [0,20,bytes.length-1]){
  const changed=Buffer.from(bytes)
  changed[i]^=1
  assert.throws(()=>check(changed))
}
assert.throws(()=>check(bytes.subarray(0,-1)))
console.log('Synthetic EMA2 verified, five negatives passed',bytes.length)
