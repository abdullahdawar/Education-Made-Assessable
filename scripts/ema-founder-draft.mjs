// Offline, unsigned, one-device proposal only. Run only after the physical bootstrap.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const [mobile,folder,authorization]=process.argv.slice(2)
const read=name=>readFileSync(resolve(folder,name))
const hash=data=>createHash('sha256').update(data).digest('hex')
const base=pathToFileURL(resolve(mobile)+'/').href
const {checkBook}=await import(base+'src/reader.ts')
const {checkTarget,courseHash}=await import(base+'src/founder.ts')
const B=await import(base+'src/preview.ts')
const S=await import(base+'src/study.ts')
const {device,until,rightsExpiry,record,physical}=JSON.parse(readFileSync(authorization))
assert(physical===true && record?.trim(),'Physical bootstrap and permission evidence required')
checkTarget(device,process.env.EMA_PHYSICAL_COMMITMENT,until)
assert(Number.isSafeInteger(rightsExpiry)&&rightsExpiry>Date.now()/1000+180*86400)
const {book,items}=JSON.parse(read('draft.json'))
const review=JSON.parse(read('review.json'))
const audit=JSON.parse(read('founder-audit.json'))
assert.equal(audit.reviewSha256,hash(read('review.json')))
assert.equal(audit.reader,'bec2e224e74d61aa7f110f018c0530fa6c4590dc')
const course=Buffer.from(JSON.stringify(book))
assert.equal(hash(course),courseHash)
assert.equal(review.courseSha256,courseHash)
assert.equal(book.course,'g2-science')
assert.equal(items.length,261)
assert.equal(review.assets.length,261)
assert.equal(review.rounds,70)
assert.equal(book.units.length,10)
assert(book.units.every(u=>u.pages.length===3 && u.practice.length===7 && u.study.worksheets.length===14))
assert.equal(items.filter(i=>i.voiceId).length,89)
assert.deepEqual(review.gaps,[['animal-features','investigate','ps']])
assert.equal(JSON.parse(read('owner-attestation.json')).source,'Sentinel_4d276e3571108191af7e04a3f94c2d12')
await checkBook(book,'public-practice-media-v5')
const files=[{path:'course.json',mime:'application/json',bytes:course.length,sha256:courseHash,rightsExpiry}]
const seen=new Set()
for(const [i,item] of items.entries()){
  const {unit,page,locale,voiceId,resourceId,number,count}=item
  const u=book.units.find(x=>x.id===unit)
  const evidence=review.assets[i]
  const original=read(item.original),data=read(item.data)
  assert.equal(hash(original),evidence.original)
  assert.equal(hash(data),evidence.derivative)
  assert.equal(data.length,evidence.bytes)
  assert.equal(voiceId,evidence.voiceId)
  const a={unit,clearance:'public-practice',bytes:data.length,sha256:hash(data),rightsExpiry}
  if(voiceId){
    B.speech(data)
    assert(original.subarray(44).equals(data)||original.equals(data))
    Object.assign(a,{page,locale,voiceId,source:u.pages.find(p=>p.id===page).hashes[locale],binding:'lesson',
      path:'speech/'+unit+'/'+page+'/'+locale+'/'+voiceId+'.mp3',mime:'audio/mpeg'})
    assert.equal(a.source,evidence.source)
  }else if(resourceId){
    Object.assign(a,{resourceId,source:courseHash,original:hash(original)})
    if(locale){
      Object.assign(a,{page,locale,number,count,binding:'worksheet',mime:B.gray,
        path:'worksheets/'+unit+'/'+locale+'/'+resourceId+'/'+number+'.grayz'})
    }else Object.assign(a,{binding:'activity',mime:S.rgb,path:'pictures/'+unit+'/'+resourceId+'.rgbz'})
    await B.pixels(new Blob([data]),!locale)
    S.checkStudyFile(book,a,courseHash)
  }else{
    await B.pixels(new Blob([data]))
    Object.assign(a,{page,locale,number,count,original:hash(original),binding:'unit',mime:B.gray,
      source:hash(JSON.stringify(u.pages.map(p=>[p.id,p.hashes[locale]]))),path:'notes/'+unit+'/'+locale+'/'+number+'.grayz'})
  }
  if(!resourceId) await B.previewBinding(book,a,true)
  assert(!seen.has(a.path))
  seen.add(a.path)
  files.push(a)
}
B.completePages(files.filter(a=>a.binding==='unit'))
S.checkStudy(book,files.slice(1),courseHash)
for(const a of files.slice(1)) a.clearance='founder-device'
const manifest=Buffer.from(JSON.stringify({schema:1,minimumReader:1,keyId:'founder-ios-v1',
  scope:'founder-ios-g2-science-v5/'+device+'/'+until,course:book.course,revision:book.revision,locale:'mul',
  units:book.units.map(u=>({id:u.id,forms:[]})),files}))
assert(manifest.toString('base64url').length<=393216)
assert(files.reduce((n,f)=>n+f.bytes,0)<=64<<20)
const header=8+Buffer.byteLength(JSON.stringify({manifest:manifest.toString('base64url'),signature:'0'.repeat(86),course:course.toString('base64url')}))
assert(header<=6<<20 && header+files.slice(1).reduce((n,f)=>n+f.bytes,0)<=66<<20)
writeFileSync(resolve(folder,'founder-manifest.bin'),manifest,{flag:'wx',mode:0o600})
console.log('Unsigned manifest SHA256',hash(manifest))
