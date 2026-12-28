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
const units=json(root+'import.json').units.filter(u=>u.grade===1&&u.subject==='mathematics')
const cross=json('docs/grade-1-stream-b-source-map.json').lessons
const safe=json('docs/grade-1-h1-stream-b-safe-inventory.json').units
const data=read('output/local/urdu-maths-data.txt').toString().trim().split('\n\n').map(b=>b.split('\n').map(t=>t.split('|')))
const hints=read('output/local/urdu-maths-hints.txt').toString().trim().split('\n').map(t=>t.split('|'))
assert.equal(data.length,13)
const labels={
Green:'سبز',Blue:'نیلا',Yellow:'پیلا',Red:'سرخ',Fifth:'پانچواں',Eighth:'آٹھواں',Ninth:'نواں',Seventh:'ساتواں',
Stick:'تیلی',Leaf:'پتّا',Stone:'پتھر',Circle:'دائرہ',Triangle:'مثلث',Square:'مربع','Square □':'مربع □','Circle ○':'دائرہ ○','Triangle △':'مثلث △','Long rectangle ▭':'لمبی مستطیل ▭',
Ball:'گیند',Cylinder:'سلنڈر',Cube:'مکعب',Can:'ڈبیا','Circle outline':'دائرے کا خاکہ','Triangle outline':'مثلث کا خاکہ','Long rectangle':'لمبی مستطیل',Neither:'کوئی نہیں',
Horizontal:'افقی',Vertical:'عمودی',Curved:'خم دار',Up:'اوپر',Down:'نیچے',Right:'دائیں',Left:'بائیں',Bag:'بستہ',Cup:'پیالی',Book:'کتاب',Bowl:'پیالہ',Chair:'کرسی',Key:'چابی',
'A strip':'پٹی A','B strip':'پٹی B',Sponge:'اسفنج','Cup B':'کپ B','Cup A':'کپ A',Ruler:'پیمانہ',Thermometer:'تھرمامیٹر','Numbered scale':'عدد والا ترازو','Marked jug':'نشان والا جگ',
'Pencil C':'پنسل C','Pencil A':'پنسل A','Pencil B':'پنسل B',Jug:'جگ',Hours:'گھنٹے',Seconds:'سیکنڈ',Months:'مہینے',July:'جولائی',Friday:'جمعہ',Thursday:'جمعرات',May:'مئی',Saturday:'ہفتہ',January:'جنوری',November:'نومبر',Sunday:'اتوار',Weeks:'ہفتے',Minutes:'منٹ',
'Square column':'مربع کا کالم','Not red row':'غیر سرخ قطار','Not square column':'غیر مربع کالم','Red row':'سرخ قطار',Rulers:'پیمانے',Books:'کتابیں',Pencils:'پنسلیں'}
function label(text){
 if(/^[0-9:]+$/.test(text))return text
 const money=text.match(/^(\d+) rupee (coin|note)$/)
 if(money)return money[1]+' روپے کا '+(money[2]==='coin'?'سکہ':'نوٹ')
 assert(labels[text],text)
 return labels[text]
}
const names='صفر ایک دو تین چار پانچ چھ سات آٹھ نو دس گیارہ بارہ تیرہ چودہ پندرہ سولہ سترہ اٹھارہ انیس بیس'.split(' ')
const numberChart='<div class="chart">'+names.map((x,i)=>'<span><bdi dir="ltr">'+i+'</bdi> '+x+'</span>').join('')+'</div>'
const frame=n=>'<div dir="ltr" class="frame">'+Array.from({length:10},(_,i)=>'<span>'+(i<n?'●':'')+'</span>').join('')+'</div>'
const clock='<svg width="190" height="190" viewBox="0 0 190 190"><circle cx="95" cy="95" r="85" fill="none" stroke="#345"/>'+Array.from({length:12},(_,i)=>'<text x="'+(95+70*Math.sin(i*Math.PI/6))+'" y="'+(101-70*Math.cos(i*Math.PI/6))+'" text-anchor="middle" font-family="Arial" font-size="17">'+(i||12)+'</text>').join('')+'</svg>'
const grid='<div class="grid"><span></span><span></span><span></span><span></span></div>'
const models={'2-2':'<p dir="ltr">●　●<br>　●<br>●　●</p>'+frame(8),'2-4':'<p dir="ltr">●　　 ●　 ●<br>　 ●　　 ●<br>●　 ●　　 ●　 ●</p>','2-5':frame(7),'2-7':frame(8)+'<p dir="ltr">●　 ●　●　 ●<br>　 ●　　 ●　 ●　●　 ●</p>','6-1':frame(4)+frame(9),'10-4':grid,'12-3':clock+clock,'12-5':clock+clock,'12-7':clock+clock}
const sheet=(heading,body)=>'<section><h1>'+heading+'</h1>'+body+'</section>'
const para=t=>'<p>'+t.replace(/[0-9]+(?:\s*[+−→:]\s*[0-9]+)*(?:\s*=\s*[0-9]+)?/g,'<bdi dir="ltr">$&</bdi>')+'</p>'
const css='@page{size:A4;margin:0}body{margin:0;color:#153c37;font:20px/2 "Noto Nastaliq Urdu","Geeza Pro"}section{box-sizing:border-box;width:793px;height:1122px;padding:48px 60px;break-after:page}section:last-child{break-after:auto}h1,h2,p{margin:0 0 10px}h1{font-size:28px}h2{font-size:23px}img{width:370px;max-height:210px;display:block;margin:auto}.box{height:330px;border:1px solid #96a29a;margin:18px 0}.line{height:66px;border-bottom:1px solid #999}bdi{font:22px Arial;unicode-bidi:isolate}.chart{display:grid;grid-template-columns:repeat(3,1fr)}.frame,.grid{display:grid;grid-template-columns:repeat(5,54px);margin:16px auto;justify-content:center}.grid{grid-template-columns:repeat(2,90px)}.frame span,.grid span{border:1px solid #888;height:52px;text-align:center}.grid span{height:90px}small{font-size:16px;display:block;line-height:1.75}section:nth-child(3) h2{font-size:20px;margin:0;line-height:1.8}section:nth-child(3) p{font-size:18px;margin:0;line-height:1.8}'
function tasksFor(i){
 if(i===0){
 const tasks=[]
 const fd=fs.openSync('curriculum/grade-1-mathematics-counting.md','r')
 try{
  const b=Buffer.alloc(1)
  let line=[]
  while(tasks.length<7&&fs.readSync(fd,b,0,1,null)){
   if(b[0]!==10){line.push(b[0]);continue}
   const t=Buffer.from(line).toString()
   if(/^\| [1-7] ·/.test(t))tasks.push(t.split('|')[2].trim())
   line=[]
  }
 }finally{fs.closeSync(fd)}
 return tasks
}
 if(i===1)return json('curriculum/grade-1-mathematics-number-names.json').practice.slice(0,7).map(x=>x.tasks[0].en)
 return json('curriculum/grade-1-maths/'+(i+1)+'.json').practice.slice(0,7).map(t=>t.task.en)
}
process.umask(0o077)
const browser=await chromium.launch({executablePath:process.env.EMA_CHROMIUM})
const page=await browser.newPage({offline:true})
await page.route('**/*',r=>r.abort())
try{
for(const [i,rows] of data.entries()){
 const u=units[i],slug=u.slug
 if(process.argv[3]&&i+1<Number(process.argv[3]))continue
 const out='output/local/urdu-g1-maths-'+slug
 const [[title,...headings],bodies,goals,tasks,prompts=[]]=rows
 const original=safe.find(x=>x.unitId===slug)
 const art=u.resources.find(r=>r.kind==='illustration')
 const svg=read(root+art.path)
 assert(!/script|href|url\(|foreignObject/i.test(svg))
 const resources=u.resources.map(r=>{
 const digest=sha(read(root+r.path))
 assert.equal(original.resources.find(x=>x.path===r.path).sha256,digest)
 return {id:r.id,path:r.path,sha256:digest}
 })
 const ids=cross.filter(x=>x.course==='g1-mathematics'&&x.unit===slug)
 assert.equal(ids.length,bodies.length)
 assert.equal(goals.length,u.objectives.length)
 assert.equal(tasks.length,7)
 const lessons=ids.map((x,j)=>{
 assert.equal(sha(u.lessons[j].body.en),x.hashes.en)
 return {id:x.id,title:headings[j],body:bodies[j]}
 })
 const rounds=u.activities.flatMap(a=>a.rounds??[])
 assert.equal(rounds.length,prompts.length)
 const practice=rounds.map((r,j)=>({id:r.id,prompt:prompts[j],hint:hints[i-2][j],choices:r.choices.map(c=>({id:c.id,label:label(c.label.en)}))}))
 const originalTasks=tasksFor(i)
 assert.equal(originalTasks.length,7)
 const written={title,goals,lessons,practice,tasks}
 const manifest={unit:slug,course:'g1-mathematics',status:'private-review-H1-held',resources,files:{},objectives:u.objectives.map((o,j)=>({id:o.reference,source:sha(o.label.en),ur:sha(goals[j])})),
 lessons:lessons.map((l,j)=>({id:l.id,source:ids[j].hashes.en,ur:sha(JSON.stringify(l))})),
 rounds:rounds.map((r,j)=>({id:r.id,source:sha(JSON.stringify([r.prompt.en,r.hint.en,...r.choices.map(c=>c.label.en)])),ur:sha(JSON.stringify(practice[j]))})),
 specialized:u.activities.filter(a=>a.type==='specialized').map(a=>a.id),
 worksheets:tasks.map((t,j)=>({number:j+1,source:sha(originalTasks[j]),ur:sha(t)}))}
 fs.mkdirSync(out,{mode:0o700})
 const image='<img src="data:image/svg+xml;base64,'+svg.toString('base64')+'">'
 const notes=sheet(title,image+'<h2>ہم کیا سیکھیں گے؟</h2>'+goals.map(para).join('')+(i===1?numberChart:''))
 +sheet('سبق',lessons.map(l=>'<h2>'+l.title+'</h2>'+para(l.body)).join(''))
 +sheet('مشق',practice.length?practice.map(r=>'<h2>'+r.prompt+'</h2>'+para(r.choices.map(c=>c.label).join('　 •　 '))+'<small>'+r.hint+'</small>').join(''):tasks.slice(0,3).map(para).join(''))
 for(const [name,html] of [['notes',notes],...tasks.map((t,j)=>['homework-'+(j+1),sheet('گھر کا کام <bdi dir="ltr">'+(j+1)+'</bdi>',para(t)+(models[(i+1)+'-'+(j+1)]??'<div class="box"></div>')+'<div class="line"></div>'.repeat(5))])]){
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
