import fs from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const [mobile,subject,only]=process.argv.slice(2)
assert(['computer-science','science','pakistan-studies','mathematics'].includes(subject))
const {chromium}=await import(pathToFileURL(resolve(mobile,'node_modules/playwright/index.mjs')))
const root='output/local/unified-classroom/'
const read=p=>fs.readFileSync(p)
const json=p=>JSON.parse(read(p))
const sha=b=>createHash('sha256').update(b).digest('hex')
const source=json('curriculum/grade-6-v2/'+subject+'.json').units
const units=json(root+'import.json').units.filter(u=>u.grade===6&&u.subject===subject)
const blocks=read('output/local/urdu-g6-'+subject+'.txt').toString().trim().split('\n\n').map(b=>b.split('\n').map(t=>t.split('|')))
assert.equal(source.length,units.length)
assert(only ? source.slice(0,blocks.length).some(s=>s.slug===only) : blocks.length===units.length)
const grid=p=>'<table dir="ltr">'+Array.from({length:4},(_,i)=>'<tr>'+Array.from({length:4},(_,j)=>{
 const k=i*4+j
 return '<td style="height:40px;text-align:center">'+(k+1)+(p?.start===k?' آغاز':p?.goal===k?' منزل':p?.blocked.includes(k)?' ×':'')+'</td>'
}).join('')+'</tr>').join('')+'</table>'
function worksheetSpace(slug,j){
 if(slug==='percentages-ratio-and-proportion'&&j===0)return '<table>'+('<tr>'+('<td style="height:38px"></td>').repeat(10)+'</tr>').repeat(10)+'</table>'
 if(slug==='coordinates-and-transformations')return '<svg width="440" height="440"><defs><pattern id="axes" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" stroke="#999" fill="none"/></pattern></defs><rect width="440" height="440" fill="url(#axes)"/><path d="M0 220H440M220 0V440" stroke="#123" stroke-width="2"/></svg>'

 if((slug==='nets-and-grid-moves'&&j>0)||(slug==='shape-area-and-angle'&&j>=3)||(slug==='evidence-and-chance'&&j===2))return '<table dir="ltr">'+('<tr>'+('<td style="height:32px"></td>').repeat(10)+'</tr>').repeat(10)+'</table>'

 if(slug==='time-across-sixty'&&j===1)return '<svg width="300" height="300"><circle cx="150" cy="150" r="130" fill="none" stroke="#444"/>'+Array.from({length:12},(_,i)=>'<text font-family="Arial" text-anchor="middle" x="'+(150+110*Math.sin(i*Math.PI/6))+'" y="'+(157-110*Math.cos(i*Math.PI/6))+'">'+(i||12)+'</text>').join('')+'<circle cx="150" cy="150" r="3"/></svg>'
 if((slug==='decimal-percent-and-ratio'&&j===0)||(slug==='tenths-and-hundredths'&&[0,2].includes(j)))return '<table dir="ltr">'+('<tr>'+('<td style="height:38px"></td>').repeat(10)+'</tr>').repeat(10)+'</table>'
 if(slug==='decimal-scale-machines'&&[0,3].includes(j))return '<table dir="ltr"><tr>'+['ہزار','سینکڑا','دہائی','اکائی','دسواں','سوواں'].map(t=>'<th>'+t+'</th>').join('')+'</tr>'+('<tr>'+'<td></td>'.repeat(6)+'</tr>').repeat(4)+'</table>'

 if(slug==='shapes-area-and-measurement'&&j<6)return '<table>'+('<tr>'+('<td style="height:38px"></td>').repeat(14)+'</tr>').repeat(11)+'</table>'
 if(slug==='position-movement-and-reflection')return '<svg width="480" height="480"><defs><pattern id="grid" x="20" y="20" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#888"/></pattern></defs><rect x="20" y="20" width="440" height="440" fill="url(#grid)" stroke="#777" transform="translate(0 0)"/>'+Array.from({length:12},(_,i)=>'<text font-family="Arial" x="'+(20+40*i)+'" y="477">'+i+'</text><text font-family="Arial" x="0" y="'+(460-40*i)+'">'+i+'</text>').join('')+'</svg>'

 if(slug==='time-and-timetables'&&j===1)return '<svg width="300" height="300"><circle cx="150" cy="150" r="130" fill="none" stroke="#444"/>'+Array.from({length:12},(_,i)=>'<text text-anchor="middle" font-family="Arial" x="'+(150+110*Math.sin(i*Math.PI/6))+'" y="'+(157-110*Math.cos(i*Math.PI/6))+'">'+(i||12)+'</text>').join('')+'<circle cx="150" cy="150" r="3"/></svg>'

 if((slug==='multiplication-and-division'&&j===0)||(slug==='fractions-and-percentages'&&j===5))return '<table dir="ltr">'+Array.from({length:j===0?11:10},(_,i)=>'<tr>'+Array.from({length:j===0?11:10},(_,k)=>'<td style="height:38px">'+(j===0&&i*k===0?Math.max(i,k)||"":'')+'</td>').join('')+'</tr>').join('')+'</table>'

 if(slug==='numbers-above-and-below-zero'&&[2,3,4,5].includes(j))return '<div dir="ltr" style="border-top:1px solid;margin-top:80px;display:flex;justify-content:space-between">'+Array.from({length:16},(_,i)=>'<span style="border-left:1px solid;height:20px">'+(j===2?i-10:'')+'</span>').join('')+'</div>'
 if(subject==='computer-science'&&iGrid.has(slug))return grid()
 return '<div class="box"></div>'
}
const iGrid=new Set(source.filter(s=>s.activities[0].rounds[0].program).map(s=>s.slug))
const sheet=(heading,body)=>'<section><h1>'+heading+'</h1>'+body+'</section>'
const para=t=>'<p>'+t.replace(/[0-9]{3} [0-9]{3}|\(−?[0-9.]+,−?[0-9.]+\)|[xy]=[x−0-9]+|[0-9]+°|\([0-9]+\+[0-9]+\)×[0-9]+|[0-9]+n\s*[+−]\s*[0-9]+|[ab]=[0-9]+|a−b|\([0-9]+,[0-9]+\)|[xy]=[0-9]+|[0-9]+ [0-9]+\/[0-9]+|\([0-9]+, [0-9]+\)|[xy] = [0-9]+|(?:Rs )?−?[0-9]+(?:,[0-9]+)*(?:\s*[+−×÷=→:/.<>]\s*−?[0-9]+)*%?/g,'<bdi dir="ltr">$&</bdi>')+'</p>'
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
 const out='output/local/urdu-g6-'+subject+'-'+slug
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
 const practice=rounds.map((r,j)=>({id:r.id,program:r.program,prompt:prompts[j],resourceId:r.resourceId??null,choices:r.choices.map(c=>({id:c.id,label:words[vocab.indexOf(c.label.en)]}))}))
 const written={title,caption,goals,lessons,practice,tasks}
 if(subject==='pakistan-studies')written.review=slug==='early-islamic-civilisation'?'religious-history-review-required':'geography-history-civics-review-required'
 if(subject==='science')written.review='scientific-safety-review-required'
 if(slug==='repair-and-fairness'||slug==='festivals-shared-respect')written.review='religious-specialist-required'
 if(slug==='pak3-maps-and-cardinal-directions')written.review='geographic-review-required'
 if(slug==='founders-and-ideas')written.review='historical-review-required'
 if(slug==='pakistan3-personal-community-safety')written.review='safety-review-required'
 const manifest={course:'g6-'+subject,unit:slug,status:'private-review',review:written.review,resources,files:{},objectives:s.objectives.map((o,j)=>({id:o.reference,source:sha(o.label.en),ur:sha(goals[j])})),
 lessons:lessons.map((l,j)=>({id:l.id,source:sha(s.lessons[j].body.en),ur:sha(JSON.stringify(l))})),
 rounds:rounds.map((r,j)=>({id:r.id,source:sha(JSON.stringify(r)),ur:sha(JSON.stringify(practice[j]))})),
 worksheets:tasks.map((t,j)=>({number:j+1,source:sha(s.homework[j].en),ur:sha(t)}))}
 assert.equal(new Set(tasks).size,7)
 fs.mkdirSync(out,{mode:0o700})
 const picture='<img src="data:image/svg+xml;base64,'+svg.toString('base64')+'">'
 const notes=[sheet(title,picture+para(caption)+'<h2>ہم کیا سیکھیں گے؟</h2>'+[...new Set(goals)].map(para).join(''))]
 for(const l of lessons)notes.push(sheet(l.title,para(l.body)))
 const step=iGrid.has(slug)?2:4
 for(let n=0;n<practice.length;n+=step)notes.push(sheet('مشق','<div class="practice">'+practice.slice(n,n+step).map(r=>'<h2>'+para(r.prompt)+'</h2>'+(r.program?grid(r.program)+para('زیادہ سے زیادہ بلاک: '+r.program.maxBlocks):'')+para(r.choices.map(c=>c.label).join('　 •　 '))).join('')+'</div>'))
 const work=tasks.map((t,j)=>['homework-'+(j+1),sheet('گھر کا کام <bdi dir="ltr">'+(j+1)+'</bdi>',para(t)+(slug==='reading-a-schematic-map'&&j<2?picture:'')+(s.homework[j].en.includes('Draw or write your reasoning')?para('اپنی وجہ لکھو یا تصویر بناؤ۔ جن حصوں سے فیصلہ کیا ان کے نام لکھو۔'):'')+worksheetSpace(slug,j)+'<div class="line"></div>' .repeat(slug==='reading-a-schematic-map'&&j<2?3:5))])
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
