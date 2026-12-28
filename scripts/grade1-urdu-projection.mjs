import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {join} from 'node:path'

const root='output/local'
const base=join(root,'ema-templates')
const read=p=>fs.readFileSync(p)
const json=p=>JSON.parse(read(p))
const sum=b=>createHash('sha256').update(b).digest('hex')
const digest=x=>sum(JSON.stringify(x))
const cross=json('docs/grade-1-stream-b-source-map.json').lessons
const units=json(join(root,'unified-classroom/import.json')).units
const index=json(join(base,'index.invalid.json'))
const result={status:'unsigned-owner-review-only',courses:[]}
const draftNames=new Set()
for(const subject of ['science','pakistan-studies','urdu']){
 const course='g1-'+subject
 const file=join(base,course,'course.json')
 const book=json(file)
 const pin=index.entries.find(e=>e.course===course)
 assert.equal(sum(read(file)),pin.book)
 assert.equal(sum(read(join(base,course,'manifest.invalid.json'))),pin.manifest)
 assert.equal(book.course,course)
 const source=json('curriculum/grade-1-v2/'+subject+'.json').units
 const projection={course,book:pin.book,manifest:pin.manifest,units:[]}
 const native=subject==='urdu'
 assert.equal(book.units.length,source.length)
 for(const [i,u] of book.units.entries()){
  const s=source[i]
  const live=units.find(x=>x.grade===1&&x.subject===subject&&x.slug===u.id)
  assert.equal(s.slug,u.id)
  const pilot=u.id==='science-01'
  const dir=join(root,pilot?'urdu-science-pilot':subject==='science'?'urdu-'+u.id:native?'urdu-g1-'+u.id:'urdu-g1-pakistan-'+u.id)
  const mf=join(dir,'manifest.json')
  const m=json(mf),w=json(join(dir,'written.json'))
  assert.equal(m.course,course)
  assert.equal(m.unit,u.id)
  assert.equal(m.status,'private-review')
  const refs=pilot?m.sources:m.resources.map(r=>[r.path,r.sha256])
  assert.deepEqual(refs.map(r=>r[0]),live.resources.map(r=>r.path))
  for(const [path,hash] of refs)assert.equal(sum(read(join(root,'unified-classroom',path))),hash)
  const files=['written','notes',...Array.from({length:7},(_,k)=>'homework-'+(k+1))]
  assert.equal(Object.keys(m.files).length,files.length)
  for(const k of files)assert.equal(sum(read(join(dir,k+(k==='written'?'.json':'.pdf')))),pilot?m.files[k]:m.files[k].sha256)
  const map=cross.filter(x=>x.course===course&&x.unit===u.id)
  assert.equal(map.length,live.lessons.length)
  assert.equal(map.length,m.lessons.length)
  assert.equal(map.length,w.lessons.length)
  assert.deepEqual(u.pages.map(p=>p.id),map.filter(x=>!native||x.hashes.ur).map(x=>x.id))
  const lessons=map.map((x,j)=>{
   const record=m.lessons[j],row=w.lessons[j],l=live.lessons[j]
   const [id,hash,ur]=pilot?record:[record.id,record.source,record.ur]
   assert.equal(id,x.id)
   assert.equal(id,l.id??'lesson-'+(j+1))
   assert.equal(hash,x.hashes.en)
   assert.equal(hash,sum(l.body.en))
   assert.equal(ur,pilot?sum(row.join('\n')):digest(row))
   const page=u.pages.find(p=>p.id===id)
   if(!native){
    assert.equal(page.hashes.en,hash)
    assert.equal(sum(page.body.en),hash)
    assert.equal(sum(page.body.ps),page.hashes.ps)
    assert(row.length>=2&&row.every(v=>typeof v==="string"))
    return {id,en:hash,label:row[0],body:row.slice(1).join('\n\n')}
   }
   assert.equal(row.id,id)
   if(page){
    assert.equal(page.hashes.ur,x.hashes.ur)
    assert.equal(sum(page.body.ur),record.mapped)
    assert.equal(page.body.ur,row.body)
    return {id,existing:true,source:hash,hash:page.hashes.ur}
   }
   assert(!x.hashes.ur)
   const draft='urdu-'+(id==='turns-and-introductions'?'turn-taking':id)+'-review.html'
   assert.equal(record.draft,draft)
   assert.equal(sum(read(join(root,draft))),record.draftSha)
   draftNames.add(draft)
   const body=[row.body,row.supplement].join('\n\n')
   return {id,existing:false,source:hash,draftSha:record.draftSha,label:row.title,body,hash:sum(body)}
  })
  assert.equal(m.worksheets.length,7)
  for(const [j,t] of s.homework.entries())assert.equal(sum(t.en),pilot?m.worksheets[j]:m.worksheets[j].source)
  const hashes=Object.fromEntries(files.map(k=>[k,pilot?m.files[k]:m.files[k].sha256]))
  projection.units.push({id:u.id,sourceManifest:sum(read(mf)),hashes,lessons})
  if(native){
   const originals=new Map(u.pages.map(p=>[p.id,p]))
   u.pages=lessons.map((l,j)=>l.existing?originals.get(l.id):{
    id:l.id,label:{en:s.lessons[j].label.en,ur:l.label},body:{ur:l.body},hashes:{ur:l.hash}
   })
   assert.deepEqual(u.pages.filter(p=>originals.has(p.id)),[...originals.values()])
  }
 }
 if(native){
  assert.equal(book.revision,1)
  book.revision=2
  projection.reviewRevision=book
  projection.reviewDigest=digest(book)
 }
 result.courses.push(projection)
}
assert.equal(draftNames.size,19)
const out=JSON.stringify(result)
const dest=process.argv[2]
assert(dest?.startsWith('output/local/')&&!dest.includes('..'))
fs.writeFileSync(dest,out,{flag:'wx',mode:0o600})
console.log(sum(out),result.courses.map(c=>[c.course,c.units.length,c.units.flatMap(u=>u.lessons).length]))
