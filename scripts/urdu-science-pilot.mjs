import fs from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const {chromium}=await import(pathToFileURL(resolve(process.argv[2],'node_modules/playwright/index.mjs')))
const root='output/local/unified-classroom/'
const out='output/local/urdu-science-pilot/'
const read=p=>fs.readFileSync(p)
const sha=b=>createHash('sha256').update(b).digest('hex')
const u=JSON.parse(read(root+'import.json')).units.find(x=>x.slug==='science-01'&&x.grade===1&&x.subject==='science')
const map=JSON.parse(read('docs/grade-1-stream-b-source-map.json')).lessons.filter(x=>x.course==='g1-science'&&x.unit===u.slug)
const source=JSON.parse(read('curriculum/grade-1-v2/science.json')).units[0]
assert.equal(source.slug,u.slug)
const art=u.resources.find(r=>r.kind==='illustration')
const svg=read(root+art.path)
assert(!/script|href|url\(|foreignObject/i.test(svg))
const title='جاندار اور ان کی ضرورتیں'
const goals=['ملتی جلتی چیزوں کے گروہ بناؤ۔ دیکھو کون سی چیز مڑ سکتی ہے اور کون سی سخت ہے۔','بکری یا پودے کو غور سے دیکھو۔ اس کا پتھر یا شیشے سے موازنہ کرو۔','بات کرو کہ ہمیں خوراک، پانی اور ہوا کیوں چاہیے۔ دھوپ میں کھیلتے وقت سایے میں آرام کرنا اور پانی پینا کیوں ضروری ہے؟']
const lessons=[
[title,'بکری، انسان اور بڑھتا ہوا پودا جاندار ہیں۔ پتھر اور شیشہ کبھی جاندار نہیں تھے۔ جاندار بڑھتے ہیں۔ ان کو بڑھنے کے لیے مناسب ماحول چاہیے۔ کھلونا حرکت کرے تو بھی وہ کھلونا ہی ہے۔ کاغذ درخت سے بنتا ہے، اس لیے یہ پتھر سے مختلف ہے۔','انسان اور دوسرے جانور زندہ رہنے کے لیے ہوا، پانی اور مناسب خوراک چاہتے ہیں۔ گاؤں کے صحن میں ایک بکری کا سوچو۔ وہ سانس لیتی ہے، پانی پیتی ہے اور اپنے لیے مناسب خوراک کھاتی ہے۔ بتاؤ، انسان کو بھی کس چیز کی ضرورت ہے؟'],
['کسی بڑے کے ساتھ مشاہدہ','بڑھتے ہوئے پودے اور پتھر میں فرق کیسے پہچانو گے؟ کوئی بڑا ایسا پودا چنے جسے وہ جانتا ہو۔ چیزیں بڑی ہوں۔ مٹی یا پودا منہ میں نہ ڈالو۔ اگر الرجی کا خطرہ ہو تو پودے کو ہاتھ نہ لگاؤ۔ باہر کسی بڑے کے ساتھ رہو۔','پہلے اندازہ لگاؤ کہ تمہیں کیا نظر آئے گا۔ کسی بڑے کے ساتھ گملے میں لگے پودے اور ایک بڑے صاف پتھر کو دیکھو۔ دو الگ دنوں میں ایک ہی جگہ سے دونوں کو دیکھو۔ کیا کچھ بدلا؟ ہو سکتا ہے تبدیلی اتنی کم ہو کہ نظر نہ آئے۔','جو دیکھا اسے تصویر، نام یا جدول میں لکھو۔ بتاؤ کیا ہوا۔ کیا تمہارا اندازہ درست تھا؟ کوئی بڑا دو ایسی تصویریں چنے جن پر تاریخ لکھی ہو۔ بتاؤ ان میں کیا دکھائی دیتا ہے۔']]
const topics=[['جاندار اور بے جان چیزیں','چوزہ بڑھتا ہے۔ اسے خوراک، پانی اور ہوا چاہیے۔ پتھر نہ کھاتا ہے نہ سانس لیتا ہے۔ چلتا ہوا کھلونا بھی بے جان ہے۔'],['ضرورتیں','بکری اور بچے کو خوراک، پانی اور ہوا چاہیے۔ دونوں کی خوراک الگ ہو سکتی ہے۔ بکری پتے کھاتی ہے۔ بچے کے دوپہر کے کھانے سے اس کا موازنہ کرو۔']]
const rounds=[
['کون سا جاندار بڑھتا ہے؟','پتھر','پیالی','چوزہ'],
['بکری کو پینے کے لیے کیا چاہیے؟','کاغذ','پانی','ریت'],
['کون سا جاندار چل نہیں سکتا؟','پودا','دروازہ','چٹان'],
['دھکا دینے سے کھلونا گاڑی چلتی ہے۔ اس کی حرکت سے کیا پتا چلتا ہے؟','وہ سانس لیتی ہے۔','صرف حرکت سے جاندار ہونے کا پتا نہیں چلتا۔','اسے خوراک چاہیے۔']]
const tasks=['گھر کے قریب ایک جاندار اور ایک بے جان چیز کی تصویر بناؤ۔ دونوں کے نام لکھو۔','جانداروں کے گرد دائرہ لگاؤ۔ بتاؤ کہ تم نے ان میں سے کسی ایک کو کیوں چنا۔','ایک جانور کی تصویر بناؤ۔ ساتھ وہ خوراک بناؤ جو وہ کھاتا ہے اور وہ جگہ بھی دکھاؤ جہاں سے اسے پانی ملتا ہے۔','بکری، ننھا پودا، میز اور حرکت کرتا ہوا کھلونا دو گروہوں میں بانٹ کر لکھو۔','جملہ مکمل کرو۔','کھلونا گاڑی چلتی ہے۔ سمجھاؤ کہ صرف حرکت دیکھ کر ہم اسے جاندار کیوں نہیں کہہ سکتے۔','ایک پودا اور ایک چٹان بناؤ۔ ایک بات لکھو جس سے پتا چلے کہ کون سا جاندار ہے۔']
assert.equal(tasks.length,source.homework.length)
assert.equal(rounds.length,u.activities[0].rounds.length)
const meta={course:'g1-science',unit:u.slug,status:'private-review',sources:u.resources.map(r=>[r.path,sha(read(root+r.path))]),lessons:map.map((x,i)=>{
assert.equal(sha(u.lessons[i].body.en),x.hashes.en)
return [x.id,x.hashes.en,sha(lessons[i].join('\n'))]}),objectives:source.objectives.map(x=>x.reference),rounds:u.activities[0].rounds.map(r=>[r.id,r.choices.map(c=>c.id)]),worksheets:source.homework.map(x=>sha(x.en)),files:{}}
fs.mkdirSync(out,{mode:0o700})
const browser=await chromium.launch({executablePath:process.env.EMA_CHROMIUM})
try{
const page=await browser.newPage({offline:true,viewport:{width:794,height:1123}})
await page.route('**/*',r=>r.abort())
const box='<div class="box"></div>',lines='<div class="line"></div>'.repeat(4)
const picture='<img src="data:image/svg+xml;base64,'+svg.toString('base64')+'"><p>سبز پودا بڑھ رہا ہے۔ اس کے پاس پڑا پتھر کبھی جاندار نہیں تھا۔</p>'
const sheet=(heading,content)=>'<section><h1>'+heading+'</h1>'+content+'</section>'
const notes=sheet(title,picture+'<h2>ہم کیا سیکھیں گے؟</h2>'+goals.map(g=>'<p>'+g+'</p>').join('')+lessons[0].slice(1).map(t=>'<p>'+t+'</p>').join(''))+sheet('مزید مثالیں',topics.map(t=>'<h2>'+t[0]+'</h2><p>'+t[1]+'</p>').join(''))+sheet(lessons[1][0],lessons[1].slice(1).map(t=>'<p>'+t+'</p>').join('')+box)+sheet('زندگی کے کھوجی','<p>ہر سوال کا ایک جواب چنو۔</p>'+rounds.map((r,i)=>'<h2>'+r[0]+'</h2><p>'+r.slice(1).join('　 •　 ')+'</p><small>'+(i===3?'دھکا دینے سے بے جان چیز بھی حرکت کر سکتی ہے۔':'سبق کی مثال دوبارہ پڑھو اور جوابوں کا موازنہ کرو۔')+'</small>').join(''))
const extras=[box+box,'<h2>مرغی　　 پتھر　　 پودا　　 پیالی</h2>'+lines,box+box,'<h2>پہلا گروہ</h2>'+lines+'<h2>دوسرا گروہ</h2>'+lines,'<h2>بچے اور چوزے دونوں کو ____، ____ اور ____ کی ضرورت ہے۔</h2>'+lines,lines,box+lines]
for(const [name,content] of [['notes',notes],...tasks.map((t,i)=>['homework-'+(i+1),sheet('گھر کا کام '+(i+1),'<p>'+t+'</p>'+extras[i])])]){
const html='<html lang="ur" dir="rtl"><meta charset="utf-8"><style>@page{size:A4;margin:0}body{margin:0;font:20px/2.05 "Noto Nastaliq Urdu","Geeza Pro";color:#153c37}section{box-sizing:border-box;width:793px;height:1122px;padding:48px 60px;break-after:page}section:last-child{break-after:auto}h1,h2,p{margin:0 0 9px}h1{font-size:30px}h2{font-size:23px}img{width:380px;display:block;margin:auto}.box{height:270px;border:1px solid #999;margin:20px 0}.line{height:64px;border-bottom:1px solid #999}</style>'+content
await page.setContent(html)
await page.evaluate(()=>document.fonts.ready)
assert(await page.evaluate(()=>[...document.querySelectorAll('section')].every(s=>s.scrollHeight<=s.clientHeight&&s.scrollWidth<=s.clientWidth)))
const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true})
fs.writeFileSync(out+name+'.pdf',pdf)
meta.files[name]=sha(pdf)
}
const written=JSON.stringify({title,goals,lessons,topics,rounds,tasks},null,2)
fs.writeFileSync(out+'written.json',written)
meta.files.written=sha(written)
meta.topics=source.lessons.map((l,i)=>[l.id,sha(l.body.en),sha(topics[i].join('\n'))])
fs.writeFileSync(out+'manifest.json',JSON.stringify(meta,null,2))
}finally{await browser.close()}
