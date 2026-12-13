import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const started = performance.now()
const root = resolve(process.env.EMA_PLAYWRIGHT_ROOT || 'output/local/browser-tools')
const { chromium } = createRequire(resolve(root, 'package.json'))('playwright')
const origin = 'http://127.0.0.1:5193'
const browser = await chromium.launch({ executablePath: process.env.EMA_CHROME_PATH })
try {
  const page = await browser.newPage({viewport:{width:1440,height:900}})
  const api = async (path, data) => {
    const response = data === undefined ? await page.request.get(origin+'/api/v2'+path)
      : await page.request.post(origin+'/api/v2'+path,{data,headers:{Origin:origin}})
    assert.ok(response.ok(), path)
    return response.json()
  }
  await page.goto(origin)
  await page.locator('a[href="/grades/1"]').click()
  await page.locator('a[href="/courses/3"]').click()
  await page.getByRole('heading',{name:'Cumulative examinations'}).waitFor()
  const { units: [counting, next] } = await api('/courses/3')
  assert.equal(next.availability,'locked')
  await page.locator(`a[href="/units/${counting.id}"]`).click()
  await page.locator('#lessons article p').first().waitFor()
  await page.getByRole('button',{name:'پښتو',exact:true}).click()
  assert.equal(await page.locator('html').getAttribute('dir'),'rtl')
  await page.getByRole('button',{name:'EN',exact:true}).click()
  const player = page.locator('.classroom-narration')
  for (const voice of ['bella','adam']) {
    await player.getByLabel('Narrator',{exact:true}).selectOption(voice)
    await player.getByRole('button',{name:'Play section',exact:true}).click()
    await page.waitForFunction(()=>{const a=document.querySelector('audio');return a && !a.paused && a.duration>0})
  }
  const pdfPath=await page.locator('#homework a').first().getAttribute('href')
  const pdf=await page.request.get(origin+pdfPath)
  assert.equal((await pdf.body()).subarray(0,4).toString(),'%PDF')
  await page.locator('#activities h3').first().waitFor()

  const [first] = await api(`/units/${counting.id}/assessments`)
  for (let n=0;n<2;n++) {
    const attempt = await api(`/assessments/${first.id}/attempts`,{})
    const q=attempt.questions[0]
    await api(`/attempts/${attempt.id}/submit`,{responses:{[q.id]:q.type==='multiple_choice'?q.options[0].id:q.type==='true_false'?'true':'1'}})
  }
  assert.equal((await api('/courses/3')).units[1].availability,'locked')
  await page.reload()
  await page.locator('#assessments').getByRole('button',{name:'Start test',exact:true}).first().click()
  const active = page.locator('fieldset.answer-options input, label.written-answer input, label.written-answer textarea').first()
  await active.waitFor()
  if (await active.getAttribute('type') === 'radio') await active.check()
  else await active.fill('1')
  await page.getByRole('button',{name:'Review submission'}).click()
  await page.getByRole('button',{name:'Submit test',exact:true}).click()
  await page.getByRole('heading',{name:'Assessment results'}).waitFor()
  await page.getByText('Marks awarded',{exact:true}).waitFor()
  await page.getByText('Marks awaiting review',{exact:true}).waitFor()
  assert.equal((await api('/courses/3')).units[1].availability,'available')
  await page.goto(origin+`/units/${next.id}`)
  await page.locator('#lessons').waitFor()
  console.log(`Presentation UI rehearsal passed in ${((performance.now()-started)/1000).toFixed(1)} seconds`)
} finally {
  await browser.close()
}
