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
const source=json('curriculum/grade-1-v2/pakistan-studies.json').units
const units=json(root+'import.json').units.filter(u=>u.grade===1&&u.subject==='pakistan-studies')
const cross=json('docs/grade-1-stream-b-source-map.json').lessons
const safe=json('docs/grade-1-h1-stream-b-safe-inventory.json').units
const data=read('output/local/urdu-pakistan-studies-data.txt').toString().trim().split('\n\n').map(b=>b.split('\n').map(t=>t.split('|')))
assert.equal(data.length,8)
process.umask(0o077)
const browser=await chromium.launch({executablePath:process.env.EMA_CHROMIUM})
const page=await browser.newPage({offline:true})
await page.route('**/*',r=>r.abort())
const sheet=(heading,body)=>'<section><h1>'+heading+'</h1>'+body+'</section>'
const para=t=>'<p>'+t.replace(/\d+/g,'<bdi dir="ltr">$&</bdi>')+'</p>'
const boxes='<div class="box"></div>'.repeat(2)
const lines='<div class="line"></div>'.repeat(5)
const table=labels=>'<table><tr>'+labels.map(x=>'<th>'+x+'</th>').join('')+'</tr>'+('<tr>'+'<td></td>'.repeat(labels.length)+'</tr>').repeat(2)+'</table>'
const pair=(a,b)=>'<h2>'+a+'</h2><div class="box"></div><h2>'+b+'</h2><div class="box"></div>'
const extras=[
[boxes,lines,boxes,table(['مشترک پسند','مختلف پسند']),boxes,lines,lines],
[boxes,boxes,lines,lines,boxes,boxes,lines],
[boxes,lines,lines,boxes,boxes,lines,boxes],
[boxes,lines,boxes,boxes,boxes,lines,lines],
[boxes,lines,lines,boxes,boxes,lines,lines],
[lines,lines,boxes,boxes,lines,boxes,lines],
[boxes,boxes,lines,boxes,boxes,lines,boxes],
[boxes,lines,lines,boxes,boxes,lines,lines]]
const css='@page{size:A4;margin:0}body{margin:0;color:#153c37;font:21px/2.05 "Noto Nastaliq Urdu","Geeza Pro"}section{box-sizing:border-box;width:793px;height:1122px;padding:48px 60px;break-after:page}section:last-child{break-after:auto}h1,h2,p{margin:0 0 12px}h1{font-size:30px}h2{font-size:23px}img{width:390px;max-height:230px;display:block;margin:auto}.box{height:270px;border:1px solid #999;margin:20px 0}.line{height:64px;border-bottom:1px solid #999}table{width:100%;border-collapse:collapse}td,th{border:1px solid #999;height:80px}'
try{
for(const [i,rows] of data.entries()){
 const u=units[i],s=source[i],slug=u.slug
 assert.equal(slug,s.slug)
 if(process.argv[3]&&process.argv[3]!==slug)continue
 const out='output/local/urdu-g1-pakistan-'+slug
 const [head,...rest]=rows
 const [title,...labels]=head,caption=rest[6][0],lessons=rest[0].map((t,j)=>[labels[j],t]),goals=rest[1],rounds=rest.slice(2,5),tasks=rest[5]
 assert.equal(goals.length,u.objectives.length)
 assert.equal(tasks.length,7)
 assert.equal(s.homework.length,7)
 const act=u.activities[0]
 assert.equal(act.rounds.length,rounds.length)
 const art=u.resources.find(r=>r.kind==='illustration')
 const svg=read(root+art.path)
 assert(!/script|href|url\(|foreignObject/i.test(svg))
 const original=safe.find(x=>x.unitId===slug)
 const resources=u.resources.map(r=>{
 const digest=sha(read(root+r.path))
 assert.equal(original.resources.find(x=>x.path===r.path).sha256,digest)
 return {id:r.id,path:r.path,sha256:digest}
 })
 const ids=cross.filter(x=>x.course==='g1-pakistan-studies'&&x.unit===slug)
 const written={title,caption,goals,lessons,rounds,tasks,activityTitle:'جو سیکھا اسے آزماؤ',instructions:'ہر سوال کا ایک جواب چنو۔',hint:'سبق کی مثال دوبارہ پڑھو، پھر اس صورت پر غور کرو۔'}
 const manifest={unit:slug,course:'g1-pakistan-studies',status:'private-review',resources,files:{},objectives:u.objectives.map((o,j)=>({id:o.reference,source:sha(o.label.en),ur:sha(goals[j])})),
 lessons:ids.map((x,j)=>{
 assert.equal(sha(u.lessons[j].body.en),x.hashes.en)
 assert.equal(s.lessons[j].body.en,u.lessons[j].body.en)
 return {id:x.id,source:x.hashes.en,ur:sha(JSON.stringify(lessons[j]))}
 }),activity:act.id,rounds:act.rounds.map((r,j)=>{
 assert.equal(r.choices.length,rounds[j].length-1)
 assert.equal(r.hint.en,'Read the related lesson example again, then try this situation.')
 return {id:r.id,choices:r.choices.map(c=>c.id),source:sha(JSON.stringify([r.prompt.en,...r.choices.map(c=>c.label.en),r.hint.en])),ur:sha(JSON.stringify(rounds[j]))}
 }),worksheets:tasks.map((t,j)=>({number:j+1,source:sha(s.homework[j].en),ur:sha(t)}))}
 assert.equal(ids.length,2)
 fs.mkdirSync(out,{mode:0o700})
 const notes=sheet(title,'<img src="data:image/svg+xml;base64,'+svg.toString('base64')+'">'+para(caption)+'<h2>ہم کیا سیکھیں گے؟</h2>'+goals.map(para).join(''))+
 sheet('سبق',lessons.map(l=>'<h2>'+l[0]+'</h2>'+para(l[1])).join(''))+
 sheet(written.activityTitle,para(written.instructions)+rounds.map(r=>'<h2>'+r[0]+'</h2>'+para(r.slice(1).join('　 •　 '))+para(written.hint)).join(''))
 for(const [name,html] of [['notes',notes],...tasks.map((t,j)=>['homework-'+(j+1),sheet('گھر کا کام '+(j+1),para(t)+(i===5&&j===1?'<div dir="ltr" style="font:24px/2 sans-serif">'+Array.from({length:31},(_,n)=>n+1).join('　 ')+'</div>':i===5&&j===2?'<img style="width:610px;max-height:360px" src="data:image/svg+xml;base64,'+Buffer.from(svg.toString().replace(/fill="[^"]+"/g,'fill="white" stroke="black"').replace('stroke="black" stroke="#bcc9b8"','stroke="black"').replace('stroke="#bcc9b8"','')).toString('base64')+'">':extras[i][j]))])]){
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
}finally{await browser.close()}
