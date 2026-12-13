import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'

const tools = process.env.EMA_PLAYWRIGHT_ROOT
const {chromium} = createRequire(resolve(tools, 'package.json'))('playwright')
const grade = Number(process.env.EMA_BROWSER_GRADE || 3)
assert.ok([3, 4, 5, 6].includes(grade))
const origin = process.env.EMA_BROWSER_URL || 'http://127.0.0.1:5197'
const {units: authored} = JSON.parse(await readFile(new URL(`../../../curriculum/grade-${grade}-v2/urdu.json`, import.meta.url)))
const browser = await chromium.launch({executablePath: process.env.EMA_CHROME_PATH})
try {
  const learner = await browser.newContext()
  async function api(path, method = 'GET', data, status = 200) {
    const send = () => learner.request.fetch(origin + '/api/v2' + path, {
      method, data, headers: method === 'GET' ? {} : {Origin: origin},
    })
    let response = await send()
    if (response.status() === 429) {
      await new Promise(resolve => setTimeout(resolve, (Number(response.headers()['retry-after']) + 1) * 1000))
      response = await send()
    }
    assert.equal(response.status(), status, path)
    const body = await response.text()
    assert.doesNotMatch(body, /"(?:rubric|fingerprint)"\s*:/u)
    return JSON.parse(body)
  }
  const {subjects} = await api('/grades/' + grade + '/subjects')
  if (grade === 3) assert.deepEqual(Object.fromEntries(subjects.filter(s => ['science','english','mathematics','urdu'].includes(s.slug)).map(s => [s.slug, s.unitCount])),
    {science:12, english:12, mathematics:12, urdu:10})
  const course = '/courses/' + subjects.find(s => s.slug === 'urdu').id
  const {units} = await api(course)
  assert.deepEqual(units.map(unit => unit.slug), authored.map(unit => unit.slug))
  async function begin(form, count) {
    const attempt = await api('/assessments/' + form.id + '/attempts', 'POST', {}, 201)
    assert.ok(attempt.questions.length)
    if (count) assert.equal(attempt.questions.length, count)
    assert.ok(attempt.questions.every(q => q.answer === undefined && q.prompt.ur && !q.prompt.en && !q.prompt.ps))
    return attempt
  }
  async function submit(attempt) {
    const responses = Object.fromEntries(attempt.questions.map(q => [q.id, q.options?.[0]?.id ?? 'یہ اردو میں ایک تحریری جواب ہے۔']))
    const result = await api('/attempts/' + attempt.id + '/submit', 'POST', {responses})
    assert.equal(result.pendingMarks, attempt.questions.filter(q => q.type === 'long_answer').reduce((sum, q) => sum + q.marks, 0))
  }
  const exams = await api(course + '/examinations')
  if (grade === 3 || process.env.EMA_FULL_COURSE === '1') assert.equal(exams.length, 2)
  for (const exam of exams) await submit(await begin(exam, grade === 3 ? 10 : undefined))
  assert.equal((await api(course)).units[0].completedCount, 0)
  for (const [i, unit] of units.entries()) {
    const path = '/units/' + unit.id
    const {lessons, resources, narrationLanguages} = await api(path)
    assert.equal(lessons.length, authored[i].lessons.length)
    assert.ok(lessons.every(lesson => lesson.body.ur && !lesson.body.en && !lesson.body.ps))
    assert.deepEqual([...narrationLanguages].sort(), ['ur'])
    assert.deepEqual(await api(path + '/narration'), [])
    const pdfs = resources.filter(r => r.kind === 'notes' || r.kind === 'homework')
    assert.equal(pdfs.length, 8)
    assert.ok(pdfs.every(pdf => pdf.language === 'ur'))
    for (const pdf of pdfs) {
      const response = await learner.request.get(origin + pdf.url)
      assert.equal(response.status(), 200)
      assert.equal((await response.body()).subarray(0, 4).toString(), '%PDF')
    }
    const forms = await api(path + '/assessments')
    assert.equal(forms.length, 3)
    const next = units[i + 1]
    if (next) {
      const nextPath = '/units/' + next.id
      await api(nextPath, 'GET', undefined, 403)
      await api(nextPath + '/assessments', 'GET', undefined, 403)
      assert.equal((await learner.request.get(origin + '/api/v2' + nextPath + '/resources/review-notes-ur')).status(), 403)
      if (i === 0) {
        await begin(forms[2])
        await api(nextPath, 'GET', undefined, 403)
      }
      await submit(await begin(forms[0]))
      await api(nextPath, 'GET', undefined, 403)
      if (i === 0) {
        await submit(await begin(forms[0]))
        await api(nextPath, 'GET', undefined, 403)
      }
      await submit(await begin(forms[1]))
      await api(nextPath)
      assert.equal((await api(course)).units[i].completedCount, 2)
      await api(path)
      console.log('PASS unlocked ' + next.slug)
    } else if (grade === 3) await begin(forms[0])
    else for (const form of forms) await submit(await begin(form))
  }
  const state = await learner.storageState()
  await learner.close()
  console.log('PASS isolated inventory, Urdu-only downloads, narration fallback API and private teacher-review scoring')

  for (const width of grade === 3 ? [390, 1440] : [390, 768, 1440]) {
    const interfaceLanguage = width === 390 ? 'پښتو' : 'EN'
    const context = await browser.newContext({storageState:state,viewport:{width,height:900},hasTouch:width===390})
    const page = await context.newPage()
    for (const [index, unit] of units.entries()) {
      const [activity] = authored[index].activities
      await page.goto(origin + '/units/' + unit.id + '#activities')
      await page.getByRole('button', {name:interfaceLanguage, exact:true}).click()
      const game = page.locator('.activity-panel').filter({has:page.getByRole('heading',{name:activity.title.ur,exact:true})})
      async function press(name) {
        const button = game.getByRole('button',{name, exact:true})
        if (width===390) await button.tap()
        else await button.press('Space')
      }
      assert.equal(await game.getAttribute('dir'), 'rtl')
      assert.equal(await game.getAttribute('lang'), 'ur')
      assert.equal(await page.locator('#lessons article[lang=ur][dir=rtl]').count(), authored[index].lessons.length)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      const first = activity.rounds[0]
      await press(first.choices.find(choice => choice.id !== [first.answer].flat()[0]).label.ur)
      await press('جواب جانچیں')
      await game.getByText('دوبارہ کوشش کریں۔',{exact:true}).waitFor()
      await press('اشارہ')
      await game.getByText(first.hint.ur,{exact:true}).waitFor()
      if (Array.isArray(first.answer)) await press('پچھلا انتخاب واپس لیں')
      for (const [i, round] of activity.rounds.entries()) {
        for (const [j, id] of [round.answer].flat().entries()) {
          const name = round.choices.find(choice => choice.id === id).label.ur
          if (width === 1440 && i === 0 && j === 0 && activity.type === 'drag-and-drop') {
            await game.getByRole('button',{name,exact:true}).dragTo(game.locator('.activity-sequence'))
          } else await press(name)
        }
        if (activity.type === 'word-construction') {
          const expected = round.answer.map(id => round.choices.find(c => c.id === id).label.ur).join('')
          assert.equal(await game.locator('output').textContent(), expected)
        }
        await press('جواب جانچیں')
        await game.getByText('درست!',{exact:true}).waitFor()
        await press('آگے بڑھیں')
      }
      await game.getByText('سرگرمی مکمل۔',{exact:true}).waitFor()
      await press('پھر کھیلیں')
      await game.getByText(first.prompt.ur,{exact:true}).waitFor()
      console.log('PASS seven rounds at ' + width + 'px · ' + unit.slug + ' · Urdu')
    }
    await context.close()
  }
} finally {
  await browser.close()
}
