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
const S=await import(base+'src/study.ts')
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
  const study=book.units.some(u=>u.study!==undefined)
  const scope='public-practice-media-v'+(study?5:4)
  if(study) assert(book.course==='g2-science' && book.units.every(u=>u.study&&u.practice?.length))
  assert(typeof book.title==='string'&&book.title.trim())
  await checkBook(book,scope)
  const course=json(book)
  assert(course.length<=4<<20 && items.length>0 && items.length<=(study?384:192))
  const files=[{path:'course.json',mime:'application/json',bytes:course.length,sha256:sha(course),rightsExpiry:expiry}]
  const media=[],evidence=[],voices=new Map()
  let size=course.length
  for(const u of book.units){
    assert.deepEqual(Object.keys(u).sort(),study?['id','label','pages','practice','programs','study']:u.practice?['id','label','pages','practice','programs']:['id','label','pages','programs'])
    for(const r of u.practice??[]) assert.deepEqual(Object.keys(r).sort(),study?['explain','hint','id','prompt','resourceId','solution','take','tiles']:['explain','hint','id','prompt','solution','take','tiles'])
    assert.deepEqual(u.programs,[])
    for(const p of u.pages){
      assert.deepEqual(Object.keys(p).sort(),['body','hashes','id','label'])
      assert.deepEqual(Object.keys(p.hashes).sort(),Object.keys(p.body).sort())
      for(const [lang,text] of Object.entries(p.body)) assert.equal(sha(text),p.hashes[lang])
    }
  }
  for(const {unit,page,locale,voiceId,original,data,number,count,provenance,resourceId} of items){
    const u=book.units.find(x=>x.id===unit)
    const audio=!!voiceId
    const a={unit,page,locale,bytes:data.length,sha256:sha(data),rightsExpiry:expiry,
      clearance:'public-practice',binding:audio?'lesson':'unit',mime:audio?'audio/mpeg':B.gray}
    assert(original.length && original.length<=2<<20 && data.length && provenance?.trim())
    if(resourceId!==undefined){
      assert(study && !audio)
      const picture=locale===undefined
      const shared={unit,resourceId,original:sha(original),source:sha(course),bytes:data.length,
        sha256:sha(data),rightsExpiry:expiry,clearance:'public-practice'}
      if(picture){
        assert(page===undefined&&count===undefined&&number===undefined)
        Object.assign(a,shared,{binding:'activity',mime:S.rgb,path:'pictures/'+unit+'/'+resourceId+'.rgbz'})
        delete a.page
        delete a.locale
      }else{
        assert.equal(original.subarray(0,5).toString(),'%PDF-')
        Object.assign(a,shared,{binding:'worksheet',number,count,path:'worksheets/'+unit+'/'+locale+'/'+resourceId+'/'+number+'.grayz'})
      }
      await B.pixels(new Blob([data]),picture)
      S.checkStudyFile(book,a,sha(course))
    }else if(audio){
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
    if(resourceId===undefined) await B.previewBinding(book,a,true)
    assert(!files.some(f=>f.path===a.path))
    evidence.push({path:a.path,original:sha(original),derivative:a.sha256,source:a.source,...(voiceId?{voiceId}:{}),provenance})
    files.push(a)
    media.push(data)
    size+=data.length
  }
  B.completePages(files.slice(1).filter(a=>a.binding==='unit'))
  if(study) S.checkStudy(book,files.slice(1),sha(course))
  assert(size<=64<<20)
  const raw=json({schema:1,minimumReader:1,keyId:'pilot',scope,course:book.course,
    revision:book.revision,locale:'mul',units:book.units.map(u=>({id:u.id,forms:[]})),files})
  assert(raw.toString('base64url').length<=(study?393216:262144))
  return {raw,course,media,evidence,expiry,scope}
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
    scope:p.scope,decision:'approved',manifest:sha(p.raw),evidence:p.evidence})
  verifyPin(signerPin,p.raw,signature)
  const pack={manifest:p.raw.toString('base64url'),course:p.course.toString('base64url'),signature:signature.toString('base64url')}
  assert(json(pack).length+8<=6<<20)
  const bytes=frame(pack,p.media)
  assert(bytes.length<=66<<20)
  return bytes
}
if(mode==='synthetic'||mode==='synthetic5'){
  const reviewer=generateKeyPairSync('ed25519'), signer=generateKeyPairSync('ed25519')
  const body={en:'Observe a seed.'}
  const book={mode:'reader',course:'g2-science',revision:1,title:'Synthetic',units:[{id:'garden',programs:[],label:body,pages:[{id:'seed',body,label:body,hashes:{en:sha(body.en)}}]}]}
  const sound=Buffer.alloc(3*192)
  for(let i=0;i<sound.length;i+=192) sound.set([255,243,132,192],i)
  const items=[{unit:'garden',page:'seed',locale:'en',voiceId:'bella',provenance:'synthetic frames only',original:sound,data:sound}]
  if(mode==='synthetic5'){
    const {studyFixture}=await import(base+'tests/study-fixture.js')
    const {signer:fixtureSigner}=await import(base+'tests/practice-fixture.js')
    const original=Buffer.from('%PDF-synthetic')
    const {pack,bytes}=studyFixture(fixtureSigner(),{original,pages:[Buffer.alloc(1024*1448)]})
    Object.assign(book,JSON.parse(Buffer.from(pack.course,'base64url')))
    items.length=0
    let offset=8+bytes.readUInt32BE(4)
    for(const a of JSON.parse(Buffer.from(pack.manifest,'base64url')).files.slice(1)){
      const data=bytes.subarray(offset,offset+a.bytes)
      offset+=a.bytes
      const picture=a.binding==='activity'
      const source=picture?Buffer.concat([Buffer.from('P6\n768 432\n255\n'),(await import('node:zlib')).gunzipSync(data)]):original
      items.push({...a,data,original:source,provenance:'synthetic study fixture'})
    }
  }
  const expiry=Math.floor(Date.now()/1000)+365*86400
  for(const course of ['g2-islamiyat','g2-computer-science','g2-sciences','G2-science','g2-science\n','__proto__'])
    await assert.rejects(prepare({...book,course},items,expiry),/Unknown or withheld/)
  const p=await prepare(book,items,expiry)
  if(mode==='synthetic5'){
    await assert.rejects(prepare(book,items.slice(0,1),expiry))
    const changed=structuredClone(book)
    changed.units[0].practice[0].resourceId='wrong'
    await assert.rejects(prepare(changed,items,expiry))
    const oversized=structuredClone(book)
    Object.assign(oversized.units[0].practice[0],{tiles:Array(5).fill({en:'Tile'}),take:4,solution:[0,1,2,3]})
    await assert.rejects(prepare(oversized,items,expiry))
    await assert.rejects(prepare(book,[...items,items[0]],expiry))
    await assert.rejects(prepare(book,items.map(i=>({...i,original:Buffer.from('%PDF-wrong')})),expiry))
    await assert.rejects(prepare(book,items.map(i=>({...i,data:Buffer.alloc(1)})),expiry))
  }
  const signerPin=pin(signer.publicKey)
  const ledger=json({reviewers:['fixture A','fixture B'],rights:'synthetic only',authority:'fixture signer',signerPin,expiry:p.expiry,scope:p.scope,decision:'approved',manifest:sha(p.raw),evidence:p.evidence})
  const approval=sign(null,ledger,reviewer.privateKey),sig=sign(null,p.raw,signer.privateKey)
  const run=()=>finish(p,ledger,approval,sig,pin(reviewer.publicKey),signerPin)
  const bytes=run()
  approval[0]^=1
  assert.throws(run)
  approval[0]^=1
  sig[0]^=1
  assert.throws(run)
  save('synthetic.ema',bytes)
  save('synthetic.json',json({pin:signerPin,course:book.course,revision:book.revision,bytes:bytes.length,sha256:sha(bytes),manifestSha256:sha(p.raw),expires:p.expiry}))
}else{
  assert(['prepare','finish','inspect'].includes(mode))
  const input=JSON.parse(read(mode==='inspect'?'draft.json':'input.json'))
  const p=await prepare(input.book,input.items.map(i=>({...i,original:read(i.original),data:read(i.data)})),mode==='inspect'?Math.floor(Date.now()/1000)+365*86400:input.expiry)
  if(mode!=='inspect'&&p.scope.endsWith('v5')){
    assert(input.book.units.length===10 && input.book.units.every(u=>u.practice.length===7 && u.study.worksheets.length===14),'Incomplete study revision')
    const source=JSON.parse(readFileSync('curriculum/grade-2-v2/science.json')).units
    assert.equal(source.length,input.book.units.length)
    for(const [i,u] of source.entries()){
      const unit=input.book.units[i]
      assert.equal(unit.id,u.slug)
      assert.deepEqual(unit.label,u.label)
      assert.deepEqual(unit.pages.map(({id,label,body})=>({id,label,body})),u.lessons)
      assert.deepEqual(unit.study.illustration.alt,u.illustration.label)
      const rounds=u.activities.flatMap(a=>a.rounds)
      assert.deepEqual(unit.practice,rounds.map(r=>({
        id:r.id,resourceId:r.resourceId,prompt:r.prompt,tiles:r.choices.map(c=>c.label),
        take:r.answer.length,solution:r.answer.map(x=>r.choices.findIndex(c=>c.id===x)),
        hint:r.hint,explain:r.explanation})))
      for(const w of unit.study.worksheets) assert.equal(w.page,'')
      for(const page of unit.pages) for(const voice of ['bella','adam','omnivoice-peshawari'])
        assert(input.items.some(a=>a.unit===u.slug&&a.page===page.id&&a.voiceId===voice),'Missing required recording')
    }
  }
  if(mode==='inspect'){
    const rawBytes=p.media.reduce((n,b)=>n+b.length,0)+p.course.length
    const envelope={manifest:p.raw.toString('base64url'),course:p.course.toString('base64url'),signature:'0'.repeat(86)}
    const header=8+json(envelope).length
    const transport=header+rawBytes-p.course.length
    assert(header<=6<<20 && transport<=66<<20)
    console.log('Unsigned review only',p.media.length,'assets',rawBytes,'raw bytes',transport,'projected transport bytes',envelope.manifest.length,'manifest characters')
    if(process.env.EMA_FOUNDER_AUDIT==='1'){
      assert(p.scope.endsWith('v5') && input.book.course==='g2-science')
      const review=JSON.parse(read('review.json'))
      assert.equal(review.courseSha256,sha(p.course))
      assert.equal(review.rounds,70)
      assert.deepEqual(review.gaps,[['animal-features','investigate','ps']])
      assert.equal(review.assets.length,p.evidence.length)
      for(const [i,a] of p.evidence.entries()){
        const r=review.assets[i]
        assert.equal(a.original,r.original)
        assert.equal(a.derivative,r.derivative)
        assert.equal(a.voiceId,r.voiceId)
      }
      const qa=generateKeyPairSync('ed25519')
      const audit=json({purpose:'founder-review-evidence-only',course:input.book.course,
        reader:'bec2e224e74d61aa7f110f018c0530fa6c4590dc',courseSha256:sha(p.course),
        reviewSha256:sha(read('review.json')),assetCount:p.media.length,missing:review.gaps,
        attestation:JSON.parse(read('owner-attestation.json')),pin:pin(qa.publicKey)})
      const signature=sign(null,audit,qa.privateKey)
      verifyPin(pin(qa.publicKey),audit,signature)
      save('founder-audit.json',audit)
      save('founder-audit.sig',signature)
      console.log('Evidence only',sha(audit),pin(qa.publicKey))
    }
  }else if(mode==='prepare'){
    save('manifest.bin',p.raw)
    save('review.json',json({manifest:sha(p.raw),expiry:p.expiry,evidence:p.evidence}))
  }else{
    const bytes=finish(p,read('ledger.json'),read('ledger.sig'),read('manifest.sig'),process.env.EMA_REVIEW_PIN,process.env.EMA_SIGNER_PIN)
    save('candidate.ema',bytes)
  }
}
