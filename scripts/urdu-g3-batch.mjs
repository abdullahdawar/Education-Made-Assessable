import fs from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const [mobile,subject,only]=process.argv.slice(2)
assert(['science','pakistan-studies','mathematics'].includes(subject))
const {chromium}=await import(pathToFileURL(resolve(mobile,'node_modules/playwright/index.mjs')))
const root='output/local/unified-classroom/'
const read=p=>fs.readFileSync(p)
const json=p=>JSON.parse(read(p))
const sha=b=>createHash('sha256').update(b).digest('hex')
const source=json('curriculum/grade-3-v2/'+subject+'.json').units
const units=json(root+'import.json').units.filter(u=>u.grade===3&&u.subject===subject)
const blocks=read('output/local/urdu-g3-'+subject+'.txt').toString().trim().split('\n\n').map(b=>b.split('\n').map(t=>t.split('|')))
assert.equal(blocks.length,units.length)
const clock='<svg width="260" height="260" viewBox="0 0 260 260"><circle cx="130" cy="130" r="116" fill="none" stroke="#345"/>'+Array.from({length:12},(_,i)=>'<text x="'+(130+95*Math.sin(i*Math.PI/6))+'" y="'+(137-95*Math.cos(i*Math.PI/6))+'" text-anchor="middle" font-family="Arial" font-size="21">'+(i||12)+'</text>').join('')+'<circle cx="130" cy="130" r="3"/></svg>'
const cells=labels=>'<table><tr>'+labels.map(x=>'<th>'+x+'</th>').join('')+'</tr>'+('<tr>'+'<td></td>'.repeat(labels.length)+'</tr>').repeat(2)+'</table>'
function worksheetSpace(slug,j){
 if(slug==='clocks-timetables-intervals'&&j===1)return clock+clock
 if(slug==='hundreds-tens-and-ones'&&j===2)return cells(['سینکڑے','دہائیاں','اکائیاں'])
 if(slug==='equivalent-fractions-and-calculations'&&j<5)return '<div dir="ltr">'+[2,4,5,10].map(n=>'<div style="display:flex;margin:12px 0">'+('<div style="height:48px;flex:1;border:1px solid #777"></div>').repeat(n)+'</div>').join('')+'</div>'
 if(slug==='measuring-and-designing'&&[3,6].includes(j))return '<svg width="440" height="300"><defs><pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="#777"/></pattern></defs><rect width="420" height="280" fill="url(#grid)" stroke="#777"/></svg>'
 if(slug==='data-investigations'&&j===1)return cells(['قسم','نشان','کل'])
 if(slug==='data-investigations'&&j===3)return cells(['','ہاں','نہیں'])
 if(slug==='chance-and-evidence'&&j===3)return cells(['رنگ','نشان','کل'])

 if(slug==='time-calendars'&&[1,2,3].includes(j))return clock
 if(slug==='place-value-workshop'&&j===2)return cells(['دہائیاں','اکائیاں'])
 if(slug==='classroom-data'&&j===2)return cells(['پھل','تعداد'])
 if(slug==='classroom-data'&&j===5)return cells(['','دائرہ','غیر دائرہ'])
 if(slug==='patterns-chance'&&[3,4].includes(j))return cells(['پہلا رخ','دوسرا رخ'])
 if(slug==='measurements'&&j===2)return '<svg width="500" height="100"><path d="M20 40H480 M20 25V55 M135 25V55 M250 25V55 M365 25V55 M480 25V55" stroke="black"/><text x="20" y="80">0</text><text x="480" y="80">8</text></svg>'
 return '<div class="box"></div>'
}
const sheet=(heading,body)=>'<section><h1>'+heading+'</h1>'+body+'</section>'
const para=t=>'<p>'+t.replace(/(?:Rs )?[0-9]+(?:\s*[+−×÷=→:/.<>]\s*[0-9]+)*/g,'<bdi dir="ltr">$&</bdi>')+'</p>'
const css='@page{size:A4;margin:0}body{margin:0;color:#153c37;font:20px/2 "Noto Nastaliq Urdu","Geeza Pro"}section{box-sizing:border-box;width:793px;height:1122px;padding:48px 60px;break-after:page}section:last-child{break-after:auto}h1,h2,p{margin:0 0 10px}h1{font-size:28px}h2{font-size:23px}img{width:400px;max-height:230px;display:block;margin:auto}.box{height:360px;border:1px solid #96a29a;margin:18px 0}.line{height:64px;border-bottom:1px solid #999}bdi{font:22px Arial;unicode-bidi:isolate}small{font-size:16px}aside{font-size:17px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #999;height:80px} .practice p{margin:0} .practice h2{font-size:20px;margin:0}'
process.umask(0o077)
const browser=await chromium.launch({executablePath:process.env.EMA_CHROMIUM})
const page=await browser.newPage({offline:true})
await page.route('**/*',r=>r.abort())
try{
for(const [i,block] of blocks.entries()){
 const u=units[i],s=source[i],slug=u.slug
 assert.equal(slug,s.slug)
 if(only&&slug!==only)continue
 const out='output/local/urdu-g3-'+subject+'-'+slug
 const [[title,caption],...rows]=block
 const lessonRows=rows.splice(0,s.lessons.length)
 const [goals,prompts,words,tasks]=rows
 assert.equal(goals.length,s.objectives.length)
 assert.equal(tasks.length,7)
 assert.equal(s.homework.length,7)
 const art=u.resources.find(r=>r.kind==='illustration')
 const svg=read(root+art.path)
 assert.equal(svg.toString().trim(),s.illustration.svg.trim())
 assert(!/script|href|url\(|foreignObject/i.test(svg))
 const resources=u.resources.map(r=>({id:r.id,path:r.path,sha256:sha(read(root+r.path))}))
 const lessons=s.lessons.map((l,j)=>{
 assert.deepEqual(l.body,u.lessons[j].body)
 assert.deepEqual(l.label,u.lessons[j].label)
 return {id:l.id,title:lessonRows[j][0],body:lessonRows[j][1]}
 })
 assert.deepEqual(s.activities,u.activities)
 const rounds=u.activities.flatMap(a=>a.rounds??[])
 assert.equal(rounds.length,prompts.length)
 const vocab=[...new Set(rounds.flatMap(r=>r.choices.map(c=>c.label.en)))]
 assert.equal(vocab.length,words.length,slug+' choices')
 const practice=rounds.map((r,j)=>({id:r.id,prompt:prompts[j],resourceId:r.resourceId??null,choices:r.choices.map(c=>({id:c.id,label:words[vocab.indexOf(c.label.en)]}))}))
 const written={title,caption,goals,lessons,practice,tasks}
 if(slug==='repair-and-fairness'||slug==='festivals-shared-respect')written.review='religious-specialist-required'
 if(slug==='pak3-maps-and-cardinal-directions')written.review='geographic-review-required'
 if(slug==='founders-and-ideas')written.review='historical-review-required'
 if(slug==='pakistan3-personal-community-safety')written.review='safety-review-required'
 const manifest={course:'g3-'+subject,unit:slug,status:'private-review',review:written.review,resources,files:{},objectives:s.objectives.map((o,j)=>({id:o.reference,source:sha(o.label.en),ur:sha(goals[j])})),
 lessons:lessons.map((l,j)=>({id:l.id,source:sha(s.lessons[j].body.en),ur:sha(JSON.stringify(l))})),
 rounds:rounds.map((r,j)=>({id:r.id,source:sha(JSON.stringify([r.prompt.en,...r.choices.map(c=>c.label.en)])),ur:sha(JSON.stringify(practice[j]))})),
 worksheets:tasks.map((t,j)=>({number:j+1,source:sha(s.homework[j].en),ur:sha(t)}))}
 assert.equal(new Set(tasks).size,7)
 fs.mkdirSync(out,{mode:0o700})
 const picture='<img src="data:image/svg+xml;base64,'+svg.toString('base64')+'">'
 const notes=[sheet(title,picture+para(caption)+'<h2>ہم کیا سیکھیں گے؟</h2>'+goals.map(para).join(''))]
 for(const l of lessons)notes.push(sheet(l.title,para(l.body)))
 for(let n=0;n<practice.length;n+=4)notes.push(sheet('مشق','<div class="practice">'+practice.slice(n,n+4).map(r=>'<h2>'+r.prompt+'</h2>'+para(r.choices.map(c=>c.label).join('　 •　 '))).join('')+'</div>'))
 const work=tasks.map((t,j)=>['homework-'+(j+1),sheet('گھر کا کام <bdi dir="ltr">'+(j+1)+'</bdi>',para(t)+(slug==='pak3-maps-and-cardinal-directions'&&j<2?picture:'')+(s.homework[j].en.includes('Draw or write your reasoning')?para('اپنی وجہ لکھو یا تصویر بناؤ۔ جن حصوں سے فیصلہ کیا ان کے نام لکھو۔'):'')+worksheetSpace(slug,j)+'<div class="line"></div>' .repeat(slug==='pak3-maps-and-cardinal-directions'&&j<2?3:5))])
 for(const [name,html] of [['notes',notes.join('')],...work]){
 await page.setContent('<html lang="ur" dir="rtl"><meta charset="utf-8"><style>'+css+'</style>'+html)
 await page.evaluate(()=>document.fonts.ready)
 assert(await page.evaluate(()=>[...document.querySelectorAll('section')].every(s=>s.scrollHeight<=s.clientHeight&&s.scrollWidth<=s.clientWidth)),slug+' '+name)
 const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true})
 assert(pdf.includes('NotoNastaliqUrdu'))
 fs.writeFileSync(out+'/'+name+'.pdf',pdf)
 manifest.files[name]={sha256:sha(pdf),pages:name==='notes'?notes.length:1}
 }
 const content=JSON.stringify(written,null,2)
 fs.writeFileSync(out+'/written.json',content)
 manifest.files.written={sha256:sha(content)}
 fs.writeFileSync(out+'/manifest.json',JSON.stringify(manifest,null,2))
 console.log(slug)
}
}finally{await browser.close()}
