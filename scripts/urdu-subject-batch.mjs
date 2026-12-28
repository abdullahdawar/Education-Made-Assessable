import fs from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const {chromium}=await import(pathToFileURL(resolve(process.argv[2],'node_modules/playwright/index.mjs')))
const root='output/local/unified-classroom/'
const read=p=>fs.readFileSync(p)
const json=p=>JSON.parse(read(p))
const sha=b=>createHash('sha256').update(b).digest('hex')
const source=json('curriculum/grade-1-v2/urdu.json').units
const units=json(root+'import.json').units.filter(u=>u.grade===1&&u.subject==='urdu')
const cross=json('docs/grade-1-stream-b-source-map.json').lessons
const safe=json('docs/grade-1-h1-stream-b-safe-inventory.json').units
const data=read('output/local/urdu-subject-data.txt').toString().trim().split('\n\n').map(b=>b.split('\n').map(t=>t.split('|')))
assert.equal(data.length,12)
process.umask(0o077)
const browser=await chromium.launch({executablePath:process.env.EMA_CHROMIUM})
const page=await browser.newPage({offline:true})
await page.route('**/*',r=>r.abort())
const sheet=(heading,body)=>'<section><h1>'+heading+'</h1>'+body+'</section>'
const para=t=>'<p>'+t.replaceAll('\n','<br>')+'</p>'
const lines='<div class="line"></div>'.repeat(6)
const box='<div class="box"></div>'
const extras=[
[1,0,1,1,0,1,1],[0,0,0,1,0,1,0],[0,0,1,0,0,0,1],[0,0,0,0,1,0,0],
[0,0,1,1,0,0,1],[0,0,1,0,0,0,1],[2,0,2,2,2,0,2],[0,0,0,1,0,0,0],
[1,1,2,0,0,1,1],[0,1,0,0,0,0,2],[0,1,0,0,1,1,1],[0,1,0,0,1,0,0]]
const css='@page{size:A4;margin:0}body{margin:0;color:#153c37;font:21px/2.1 "Noto Nastaliq Urdu","Geeza Pro"}section{box-sizing:border-box;width:793px;height:1122px;padding:48px 60px;break-after:page}section:last-child{break-after:auto}h1,h2,p{margin:0 0 12px}h1{font-size:30px}h2{font-size:24px}.model{font-size:31px;line-height:2.2}img{width:390px;max-height:210px;display:block;margin:auto}.box{height:255px;border:1px solid #999;margin:20px 0}.line{height:80px;border-bottom:1px solid #999}aside{font-size:18px}'
const models={
 '2-1':'ا، ب، پ','2-2':'ت','2-3':'پانی　　 بکری','2-5':'خ، ح، ج',
 '3-1':'س　　 ش','3-2':'ش','3-4':'کتاب　　 گائے','3-5':'گاڑی　　 ماں','3-6':'ی　　 ے',
 '4-1':'ب　　 س　　 بَس','4-2':'پُل','4-3':'کَلَم','4-4':'دال','4-6':'پُل','4-7':'بَس　　 دال',
 '5-1':'بَ','5-2':'دِل','5-4':'آ','5-6':'بھالو　　 گھڑی','5-7':'بَ، بِ، بُ، آ',
 '6-2':'یہ آم ہے اور یہ کیلا ہے۔','6-4':'ماں　　 بچّہ','6-5':'دُور　　 دَور',
 '8-1':'علی کتاب پڑھتا ہے۔','8-3':'میرا　　 میری　　 قلم　　 کتاب','9-2':'یہ گملا ہے۔',
 '11-3':'ایک　　 دو　　 تین','11-5':'سات　　 آٹھ　　 نو'
}
const plants='<svg width="310" height="160" role="img" aria-label="دو پودے">'+[85,220].map(x=>'<g transform="translate('+x+' 0)"><path d="M0 98V30" stroke="green" stroke-width="5"/><ellipse cx="-19" cy="49" rx="22" ry="12" fill="green"/><ellipse cx="19" cy="35" rx="22" ry="12" fill="green"/><path d="M-45 90H45L35 145H-35Z" fill="#bb7540"/></g>').join('')+'</svg>'
const drafts=new Set()
try{
for(const [i,rows] of data.entries()){
 const u=units[i],s=source[i],slug=u.slug
 assert.equal(slug,s.slug)
 const out='output/local/urdu-g1-'+slug
 const [[title,...labels],supplements,questions,tasks]=rows
 const act=u.activities[0]
 assert.equal(tasks.length,7)
 assert.equal(s.homework.length,7)
 assert.equal(labels.length,u.lessons.length)
 assert.equal(supplements.length,labels.length)
 assert.equal(act.rounds.length,2)
 const art=u.resources.find(r=>r.kind==='illustration')
 const svg=read(root+art.path)
 assert(!/script|href|url\(|foreignObject/i.test(svg))
 const original=safe.find(x=>x.unitId===slug)
 const resources=u.resources.map(r=>{
 const digest=sha(read(root+r.path))
 assert.equal(original.resources.find(x=>x.path===r.path).sha256,digest)
 return {id:r.id,path:r.path,sha256:digest}
 })
 const ids=cross.filter(x=>x.course==='g1-urdu'&&x.unit===slug)
 const lessonEvidence=[]
 const lessons=s.lessons.map((l,j)=>{
 const x=ids.find(x=>x.id===l.id)
 const saved=u.lessons[j]
 assert.equal(sha(saved.body.en),x.hashes.en)
 let body=saved.body.ur
 const record={id:l.id,source:x.hashes.en}
 if(body){
 assert.equal(sha(body),x.hashes.ur)
 record.mapped=sha(body)
 }else{
 const name='urdu-'+(l.id==='turns-and-introductions'?'turn-taking':l.id)+'-review.html'
 const html=read('output/local/'+name).toString()
 assert(html.includes('dir="rtl"'))
 drafts.add(name)
 record.draft=name
 record.draftSha=sha(html)
 body=html.split('</h1>')[1].split('<aside>')[0].replace(/<svg[\s\S]*?<\/svg>/g,'').replace(/<br>/g,'\n').replace(/<[^>]+>/g,' ').trim()
 }
 assert(body)
 const row={id:l.id,title:labels[j],body,supplement:supplements[j]}
 if(l.id==='picture-clues')row.body='بیج، گملا اور پودا دیکھو۔ تصویر میں کون سی چیز پہلے نظر آتی ہے؟'
 if(l.id==='prose')row.body='آمنہ نے بارش کی آواز سنی۔ وہ کھڑکی کے پاس کھڑی تھی۔ باہر مٹی گیلی تھی۔'
 if(l.id==='poem')row.body='بارش آئی، بوندیں لائی۔\nپتّوں نے پھر جان پائی۔\nچڑیا گائی، خوشی منائی۔'
 if(l.id==='middle-groups')row.supplement='ڑ، ز، ژ، س، ش، ص، ض، ط، ظ، ع، غ، ف، ق، ک، گ، ل، م، ن'

 if(l.id==='longer-reading')assert(row.supplement.split(/\s+/).length>=100)
 record.ur=sha(JSON.stringify(row))
 lessonEvidence.push(record)
 return row
 })
 const rounds=act.rounds.map((r,j)=>({id:r.id,prompt:questions[j*2],hint:questions[j*2+1],choices:r.choices.map(c=>({id:c.id,label:c.label.en}))}))
 const written={title,lessons,rounds,tasks,models:tasks.map((_,j)=>models[(i+1)+'-'+(j+1)]??null)}
 const manifest={unit:slug,course:'g1-urdu',status:'private-review',resources,files:{},objectives:u.objectives.map(o=>o.reference),lessons:lessonEvidence,activity:act.id,rounds:act.rounds.map((r,j)=>({id:r.id,source:sha(JSON.stringify([r.prompt.en,r.hint.en,...r.choices.map(c=>c.label.en)])),ur:sha(JSON.stringify(rounds[j]))})),worksheets:tasks.map((t,j)=>({number:j+1,source:sha(s.homework[j].en),ur:sha(t)}))}
 fs.mkdirSync(out,{mode:0o700})
 const image='<img src="data:image/svg+xml;base64,'+svg.toString('base64')+'">'
 const notes=sheet(title,image+'<h2>'+lessons[0].title+'</h2>'+para(lessons[0].body)+para(lessons[0].supplement))+
 sheet(lessons[1].title,para(lessons[1].body)+para(lessons[1].supplement)+(lessons[2]?'<h2>'+lessons[2].title+'</h2>'+para(lessons[2].body)+para(lessons[2].supplement):''))+
 sheet('پڑھو اور چنو',rounds.map(r=>'<h2>'+r.prompt+'</h2><p class="model">'+r.choices.map(c=>c.label).join('　 •　 ')+'</p><aside>'+r.hint+'</aside>').join(''))
 for(const [name,html] of [['notes',notes],...tasks.map((t,j)=>['homework-'+(j+1),sheet('گھر کا کام <bdi dir="ltr">'+(j+1)+'</bdi>',para(t)+(models[(i+1)+'-'+(j+1)]?'<p class="model">'+models[(i+1)+'-'+(j+1)]+'</p>':'')+(i===8&&j===5?plants:extras[i][j]?box.repeat(extras[i][j]):'')+(extras[i][j]===2?'':extras[i][j]?'<div class="line"></div>'.repeat(4):lines))])]){
 await page.setContent('<html lang="ur" dir="rtl"><meta charset="utf-8"><style>'+css+'</style>'+html)
 await page.evaluate(()=>document.fonts.ready)
 assert(await page.evaluate(()=>[...document.querySelectorAll('section')].every(s=>s.scrollHeight<=s.clientHeight&&s.scrollWidth<=s.clientWidth)),slug+' '+name)
 const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true})
 assert(pdf.includes('NotoNastaliqUrdu'))
 fs.writeFileSync(out+'/'+name+'.pdf',pdf)
 manifest.files[name]={sha256:sha(pdf),pages:name==='notes'?3:1}
 }
 const content=JSON.stringify(written,null,2)
 fs.writeFileSync(out+'/written.json',content)
 manifest.files.written={sha256:sha(content)}
 fs.writeFileSync(out+'/manifest.json',JSON.stringify(manifest,null,2))
 console.log(slug)
}
assert.equal(drafts.size,19)
}finally{await browser.close()}
