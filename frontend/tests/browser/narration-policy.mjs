import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
const { chromium }=createRequire(resolve('output/local/browser-tools/package.json'))('playwright')
const base=process.env.EMA_BROWSER_URL || 'http://127.0.0.1:5191'
const policy={ mathematics:['en','ps'], english:['en'], science:['en','ps'], urdu:['ur'],
  'pakistan-studies':['en','ps'], islamiyat:['en','ps'] }
const browser=await chromium.launch({executablePath:process.env.EMA_CHROME_PATH})
try {
  for(const width of [390,1440]){
    const context=await browser.newContext({viewport:{width,height:900},hasTouch:width<600})
    const get=async path=>{
      const response=await context.request.get(base+'/api/v2'+path)
      assert.equal(response.status(),200,path)
      return response.json()
    }
    const post=async (path,data)=>{
      const response=await context.request.post(base+'/api/v2'+path,{data,headers:{Origin:base}})
      assert.ok(response.ok(),path+' '+response.status())
      return response.json()
    }
    const page=await context.newPage()
    const {subjects}=await get('/grades/1/subjects')
    for(const s of subjects){
      const units=(await get('/courses/'+s.id)).units
      const [first,second]=units
      const unit=await get('/units/'+first.id)
      assert.deepEqual(unit.narrationLanguages,policy[s.slug])
      let playUnit=first
      let tracks=await get('/units/'+first.id+'/narration')
      assert.ok(tracks.every(t=>policy[s.slug].includes(t.language)))
      assert.ok(tracks.filter(t=>t.language==='ps'||t.language==='ur').every(t=>t.experimental))
      assert.equal((await context.request.get(base+'/api/v2/units/'+second.id+'/narration')).status(),403)
      if(s.slug==='islamiyat' && !tracks.some(t=>t.language==='en')){
        await page.goto(base+'/units/'+first.id+'#lessons')
        await page.getByText(/Ask a qualified adult to guide the Arabic/).waitFor()
        for(const next of units.slice(1)){
          const tests=await get(`/units/${playUnit.id}/assessments`)
          for(const assessment of tests.slice(0,2)){
            const attempt=await post(`/assessments/${assessment.id}/attempts`,{})
            const q=attempt.questions[0]
            const answer=q.type==='multiple_choice'?q.options[0].id:q.type==='true_false'?'true':'1'
            await post(`/attempts/${attempt.id}/submit`,{responses:{[q.id]:answer}})
          }
          playUnit=next
          tracks=await get(`/units/${playUnit.id}/narration`)
          if(tracks.some(t=>t.language==='en')) break
        }
      }
      const before=await get('/courses/'+s.id)
      await page.goto(base+'/units/'+playUnit.id+'#lessons')
      const player=page.locator('.classroom-narration')
      await player.waitFor()
      const wanted=s.slug==='urdu'?'ur':'en'
      const available=tracks.find(t=>t.language===wanted)
      assert.ok(available,s.slug+" needs sample playback")
      const section=player.getByLabel('Section',{exact:true})
      const narrator=player.getByLabel('Narrator',{exact:true})
      const button=name=>player.getByRole('button',{name,exact:true})
      const audio=player.locator('audio')
      const active=()=>page.waitForFunction(()=>{
        const recording=document.querySelector('.classroom-narration audio')
        return recording && !recording.paused && recording.duration>0
      })
      await section.selectOption(available.section)
      await narrator.selectOption(available.narrator)
      const narratorIDs=await narrator.locator('option').evaluateAll(options=>options.map(option=>option.value).sort())
      assert.deepEqual(narratorIDs,wanted==='ur'?['urdu-aegis','urdu-fasih']:['adam','bella'])
      await button('Play section').click()
      await active()
      assert.equal(await audio.evaluate(node=>new URL(node.src).pathname),available.url)
      await player.getByLabel('Speed').selectOption('1.25')
      assert.equal(await audio.evaluate(node=>node.playbackRate),1.25)
      await audio.evaluate(node=>node.pause())
      assert.ok(await audio.evaluate(node=>node.paused))
      await audio.evaluate(node=>{node.currentTime=node.duration/2})
      assert.ok(await audio.evaluate(node=>node.currentTime>0))
      await button('Restart section').click()
      assert.equal(await audio.evaluate(node=>node.currentTime),0)
      await button('Mute').click()
      assert.ok(await audio.evaluate(node=>node.muted))
      await page.getByRole('button',{name:'پښتو',exact:true}).click()
      assert.equal(await audio.count(),0)
      assert.equal(await player.getByLabel('برخه',{exact:true}).inputValue(),available.section)
      if(s.slug==='english'||s.slug==='urdu'){
        assert.equal(await player.locator('[lang]').first().getAttribute('lang'),wanted)
        assert.ok(await button('برخه واورئ').isVisible())
      }
      await page.getByRole('button',{name:'EN',exact:true}).click()
      assert.equal(await narrator.inputValue(),available.narrator)
      assert.deepEqual(await get('/courses/'+s.id),before)
      if(s.slug==='science'){
        await button('Play complete lecture').click()
        await active()
        const startingSection=await section.inputValue()
        await audio.evaluate(node=>{node.currentTime=node.duration-0.05})
        await page.waitForFunction(initial=>document.querySelector('.classroom-narration select[aria-label="Section"]')?.value!==initial,startingSection)
        await active()
        const pashto=tracks.find(track=>track.language==='ps')
        assert.ok(pashto)
        await player.getByLabel('Narration language').selectOption('ps')
        await section.selectOption(pashto.section)
        await narrator.selectOption(pashto.narrator)
        await button('Play section').click()
        await active()
        assert.equal(await audio.evaluate(node=>new URL(node.src).pathname),pashto.url)
      }
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      console.log(`PASS ${width}px ${s.slug} policy and playback`)
    }
    await context.close()
  }
}finally{await browser.close()}
