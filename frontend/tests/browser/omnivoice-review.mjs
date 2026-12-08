import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const {chromium}=createRequire(resolve('output/local/browser-tools/package.json'))('playwright')
const base=process.env.EMA_BROWSER_URL || 'http://127.0.0.1:5195'
const manifest=JSON.parse(await readFile('output/local/grade1-omnivoice/ps-import.json','utf8'))
assert.ok(manifest.length,'No imported OmniVoice test recording')
const browser=await chromium.launch({executablePath:process.env.EMA_CHROME_PATH})
try {
  for(const width of [390,1440]){
    for(const track of manifest.filter((row,index,rows)=>rows.findIndex(r=>r.Subject===row.Subject)===index)){
      const context=await browser.newContext({viewport:{width,height:900},hasTouch:width<600})
      const fresh=await browser.newContext()
      const api=async (path,body)=>{
        const response=body===undefined ? await context.request.get(base+'/api/v2'+path)
          : await context.request.post(base+'/api/v2'+path,{data:body,headers:{Origin:base}})
        assert.ok(response.ok(),path+' '+response.status())
        return response.json()
      }
      const {subjects}=await api('/grades/1/subjects')
      const course=subjects.find(s=>s.slug===track.Subject)
      const {units}=await api('/courses/'+course.id)
      const target=units.find(unit=>unit.slug===track.Unit)
      for(const unit of units.slice(0,units.indexOf(target))){
        const tests=await api(`/units/${unit.id}/assessments`)
        for(const test of tests.slice(0,2)){
          const attempt=await api(`/assessments/${test.id}/attempts`,{})
          const q=attempt.questions[0]
          const answer=q.type==='multiple_choice'?q.options[0].id:q.type==='true_false'?'true':'1'
          await api(`/attempts/${attempt.id}/submit`,{responses:{[q.id]:answer}})
        }
      }
      const recordings=await api(`/units/${target.id}/narration`)
      const expected=recordings.find(t=>t.section===track.Section&&t.language==='ps')
      assert.ok(expected)
      assert.equal(expected.narrator,'omnivoice-pbu')
      const range=await context.request.get(base+expected.url,{headers:{Range:'bytes=0-127'}})
      assert.equal(range.status(),206)
      if(units.indexOf(target)>0) assert.equal((await fresh.request.get(base+expected.url)).status(),403)
      const page=await context.newPage()
      await page.goto(`${base}/units/${target.id}#lessons`)
      await page.getByRole('button',{name:'پښتو',exact:true}).click()
      assert.equal(await page.locator('html').getAttribute('dir'),'rtl')
      const player=page.locator('.classroom-narration')
      const sections=player.getByLabel('برخه',{exact:true})
      await sections.selectOption(track.Section)
      const selector=player.getByLabel(/^د غږ ژبه/)
      await selector.selectOption('ps')
      const play=player.getByRole('button',{name:'برخه واورئ',exact:true})
      const audio=player.locator('audio')
      const active=()=>page.waitForFunction(()=>{const a=document.querySelector('.classroom-narration audio');return a&&!a.paused&&a.duration>0})
      await play.click()
      await active()
      assert.equal(await audio.evaluate(a=>new URL(a.src).pathname),expected.url)
      await audio.evaluate(a=>a.pause())
      assert.equal(await audio.evaluate(a=>a.paused),true)
      await audio.evaluate(a=>a.play())
      await active()
      await selector.selectOption('en')
      assert.equal(await audio.count(),0)
      const english=recordings.find(t=>t.section===track.Section&&t.language==='en'&&t.narrator==='bella')
      assert.ok(english)
      await play.click()
      await active()
      assert.equal(await audio.evaluate(a=>new URL(a.src).pathname),english.url)
      await selector.selectOption('ps')
      assert.equal(await audio.count(),0)
      await play.click()
      await active()
      assert.equal(await audio.evaluate(a=>new URL(a.src).pathname),expected.url)
      const next=await sections.locator('option').evaluateAll((options,current)=>options.map(x=>x.value).find(v=>v!==current),track.Section)
      if(next){
        await sections.selectOption(next)
        assert.equal(await audio.count(),0)
      }
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      console.log(`PASS ${width}px ${track.Subject} playback, language switching, lock and topic navigation`)
      await fresh.close()
      await context.close()
    }
  }
}finally{await browser.close()}
