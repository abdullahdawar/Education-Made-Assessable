import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { spawn } from 'node:child_process'

const browserRoot = resolve(process.env.EMA_PLAYWRIGHT_ROOT || 'output/local/browser-tools')
const { chromium } = createRequire(resolve(browserRoot, 'package.json'))('playwright')
const chrome = process.env.EMA_CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const origin = 'http://127.0.0.1:5193'
const scenario = process.argv[2]
const action = process.argv[3] || 'open'
assert.ok(['fresh', 'one-test'].includes(scenario) && ['reset', 'open', 'verify'].includes(action),
  'Usage: node scripts/demo-learners.mjs fresh|one-test [reset|open|verify]')
const profile = resolve('output/local/presentation/chrome', scenario)
if (action === 'open') {
  const child = spawn(chrome, [`--user-data-dir=${profile}`, '--no-first-run', origin+'/grades/1'],
    { detached:true, stdio:'ignore' })
  child.unref()
} else {
  const browser = await chromium.launchPersistentContext(profile, {executablePath:chrome})
  try {
    if (action === 'reset') await browser.clearCookies()
    const api = async (path, body) => {
      const response = body === undefined ? await browser.request.get(origin+'/api/v2'+path)
        : await browser.request.post(origin+'/api/v2'+path,{data:body,headers:{Origin:origin}})
      assert.ok(response.ok(),`${path} returned ${response.status()}`)
      return response.json()
    }
    const {subjects} = await api('/grades/1/subjects')
    const maths = subjects.find(subject=>subject.slug==='mathematics')
    const course = await api('/courses/'+maths.id)
    const [first,second] = course.units
    assert.equal(second.availability,'locked')
    if (action === 'reset' && scenario === 'one-test') {
      const list = await api(`/units/${first.id}/assessments`)
      const attempt = await api(`/assessments/${list[0].id}/attempts`,{})
      const q = attempt.questions[0]
      assert.ok(q)
      const answer = q.type==='multiple_choice' ? q.options[0].id : q.type==='true_false' ? 'true' : '1'
      const result = await api(`/attempts/${attempt.id}/submit`,{responses:{[q.id]:answer}})
      assert.equal(result.state,'submitted')
      const after = await api('/courses/'+maths.id)
      assert.equal(after.units[1].availability,'locked')
    }
    const current = await api('/courses/'+maths.id)
    assert.equal(current.units[0].completedCount, scenario === 'one-test' ? 1 : 0)
    console.log(`${scenario} learner verified. Browser profile ${profile}`)
  } finally {
    await browser.close()
  }
}
