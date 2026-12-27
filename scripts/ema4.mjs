// Offline only. Trusted pins are supplied by the custodian, never by the input ledger.
import {createHash,createPublicKey,verify,generateKeyPairSync,sign} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const [mobile,mode,dir]=process.argv.slice(2)
const base=pathToFileURL(resolve(mobile)+'/').href
const registryBytes=readFileSync(resolve(mobile,'src/courseRegistry.json'))
assert.equal(createHash('sha256').update(registryBytes).digest('hex'),'05d2d16bc95c1965b82738b88452420d044de06141dc2e95efa5e24db2229164')
const registry=JSON.parse(registryBytes)
const reviewable=id=>typeof id==='string'&&Object.hasOwn(registry,id)&&registry[id]==='review-required'
const {frame}=await import(base+'tools/frame-media.mjs')
const {checkBook}=await import(base+'src/reader.ts')
const B=await import(base+'src/preview.ts')
const sha=b=>createHash('sha256').update(b).digest('hex')
const json=o=>Buffer.from(JSON.stringify(o))
const read=name=>readFileSync(resolve(dir,name))
const save=(name,data)=>writeFileSync(resolve(dir,name),data,{flag:'wx',mode:0o600})
const pin=k=>k.export({format:'jwk'}).x
function verifyPin(key,data,sig){
  assert.match(key,/^[\w-]{43}$/)
  const pub=createPublicKey({format:'jwk',key:{kty:'OKP',crv:'Ed25519',x:key}})
  assert(verify(null,data,pub,sig))
}
async function prepare(book,items,expiry){
  assert(reviewable(book.course),'Unknown or withheld course')
  assert(Number.isSafeInteger(book.revision)&&book.revision>0)
  assert(Number.isSafeInteger(expiry)&&expiry>Date.now()/1000+180*86400)
  assert.deepEqual(Object.keys(book).sort(),['course','mode','revision','title','units'])
  await checkBook(book)
  const course=json(book)
  assert(course.length<=4<<20 && items.length>0 && items.length<=192)
  const files=[{path:'course.json',mime:'application/json',bytes:course.length,sha256:sha(course),rightsExpiry:expiry}]
  const media=[],evidence=[],voices=new Map()
  let size=course.length
  for(const u of book.units){
    assert.deepEqual(Object.keys(u).sort(),u.practice?['id','label','pages','practice','programs']:['id','label','pages','programs'])
    for(const r of u.practice??[]) assert.deepEqual(Object.keys(r).sort(),['explain','hint','id','prompt','solution','take','tiles'])
    assert.deepEqual(u.programs,[])
    for(const p of u.pages){
      assert.deepEqual(Object.keys(p).sort(),['body','hashes','id','label'])
      assert.deepEqual(Object.keys(p.hashes).sort(),Object.keys(p.body).sort())
      for(const [lang,text] of Object.entries(p.body)) assert.equal(sha(text),p.hashes[lang])
    }
  }
  for(const {unit,page,locale,voiceId,original,data,number,count,provenance} of items){
    const u=book.units.find(x=>x.id===unit)
    const audio=!!voiceId
    const a={unit,page,locale,bytes:data.length,sha256:sha(data),rightsExpiry:expiry,
      clearance:'public-practice',binding:audio?'lesson':'unit',mime:audio?'audio/mpeg':B.gray}
    assert(original.length && original.length<=2<<20 && data.length && provenance?.trim())
    if(audio){
      B.speech(data)
      assert(original.equals(data)||original.subarray(0,10).equals(Buffer.from('49443304000000000022','hex'))&&original.subarray(44).equals(data))
      assert(!voices.has(a.sha256)||voices.get(a.sha256)===voiceId)
      voices.set(a.sha256,voiceId)
      Object.assign(a,{voiceId,source:u.pages.find(p=>p.id===page).hashes[locale],path:'speech/'+unit+'/'+page+'/'+locale+'/'+voiceId+'.mp3'})
    }else{
      assert.equal(original.subarray(0,5).toString(),'%PDF-')
      await B.pixels(new Blob([data]))
      Object.assign(a,{number,count,original:sha(original),source:sha(json(u.pages.map(p=>[p.id,p.hashes[locale]]))),path:'notes/'+unit+'/'+locale+'/'+number+'.grayz'})
    }
    await B.previewBinding(book,a,true)
    assert(!files.some(f=>f.path===a.path))
    evidence.push({path:a.path,original:sha(original),derivative:a.sha256,source:a.source,voiceId,provenance})
    files.push(a)
    media.push(data)
    size+=data.length
  }
  B.completePages(files.slice(1))
  assert(size<=64<<20)
  const raw=json({schema:1,minimumReader:1,keyId:'pilot',scope:'public-practice-media-v4',course:book.course,
    revision:book.revision,locale:'mul',units:book.units.map(u=>({id:u.id,forms:[]})),files})
  assert(raw.toString('base64url').length<=262144)
  return {raw,course,media,evidence,expiry}
}
function finish(p,ledger,approval,signature,reviewPin,signerPin){
  assert.notEqual(reviewPin,signerPin)
  verifyPin(reviewPin,ledger,approval)
  const decision=JSON.parse(ledger)
  const {reviewers,rights,authority}=decision
  assert(Array.isArray(reviewers)&&new Set(reviewers.map(x=>x.trim().toLowerCase())).size>=2)
  assert([authority,rights,...reviewers].every(x=>typeof x==='string'&&x.trim()))
  assert(!reviewers.some(x=>x.trim().toLowerCase()===authority.trim().toLowerCase()))
  assert.deepEqual(decision,{reviewers,rights,authority,signerPin,expiry:p.expiry,
    scope:'public-practice-media-v4',decision:'approved',manifest:sha(p.raw),evidence:p.evidence})
  verifyPin(signerPin,p.raw,signature)
  const pack={manifest:p.raw.toString('base64url'),course:p.course.toString('base64url'),signature:signature.toString('base64url')}
  assert(json(pack).length+8<=6<<20)
  const bytes=frame(pack,p.media)
  assert(bytes.length<=66<<20)
  return bytes
}
if(mode==='synthetic'){
  const reviewer=generateKeyPairSync('ed25519'), signer=generateKeyPairSync('ed25519')
  const body={en:'Observe a seed.'}
  const book={mode:'reader',course:'g2-science',revision:1,title:'Synthetic',units:[{id:'garden',programs:[],label:body,pages:[{id:'seed',body,label:body,hashes:{en:sha(body.en)}}]}]}
  const sound=Buffer.alloc(3*192)
  for(let i=0;i<sound.length;i+=192) sound.set([255,243,132,192],i)
  const items=[{unit:'garden',page:'seed',locale:'en',voiceId:'bella',provenance:'synthetic frames only',original:sound,data:sound}]
  const expiry=Math.floor(Date.now()/1000)+365*86400
  for(const course of ['g2-islamiyat','g2-computer-science','g2-sciences','G2-science','g2-science\n','__proto__'])
    await assert.rejects(prepare({...book,course},items,expiry),/Unknown or withheld/)
  const p=await prepare(book,items,expiry)
  const signerPin=pin(signer.publicKey)
  const ledger=json({reviewers:['fixture A','fixture B'],rights:'synthetic only',authority:'fixture signer',signerPin,expiry:p.expiry,scope:'public-practice-media-v4',decision:'approved',manifest:sha(p.raw),evidence:p.evidence})
  const approval=sign(null,ledger,reviewer.privateKey),sig=sign(null,p.raw,signer.privateKey)
  const run=()=>finish(p,ledger,approval,sig,pin(reviewer.publicKey),signerPin)
  const bytes=run()
  approval[0]^=1
  assert.throws(run)
  approval[0]^=1
  sig[0]^=1
  assert.throws(run)
  save('synthetic.ema',bytes)
  save('synthetic.json',json({pin:signerPin,course:book.course,revision:1,bytes:bytes.length,sha256:sha(bytes),manifestSha256:sha(p.raw),expires:p.expiry}))
}else{
  assert(['prepare','finish','inspect'].includes(mode))
  const input=JSON.parse(read(mode==='inspect'?'draft.json':'input.json'))
  const p=await prepare(input.book,input.items.map(i=>({...i,original:read(i.original),data:read(i.data)})),mode==='inspect'?Math.floor(Date.now()/1000)+365*86400:input.expiry)
  if(mode==='inspect'){
    console.log('Unsigned review only',p.media.length,'assets',p.media.reduce((n,b)=>n+b.length,0),'bytes')
  }else if(mode==='prepare'){
    save('manifest.bin',p.raw)
    save('review.json',json({manifest:sha(p.raw),expiry:p.expiry,evidence:p.evidence}))
  }else{
    const bytes=finish(p,read('ledger.json'),read('ledger.sig'),read('manifest.sig'),process.env.EMA_REVIEW_PIN,process.env.EMA_SIGNER_PIN)
    save('candidate.ema',bytes)
  }
}
