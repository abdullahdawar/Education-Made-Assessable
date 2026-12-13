import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'

const tools = process.env.EMA_PLAYWRIGHT_ROOT || '../Education-Made-Assessable-platform-v2/output/local/browser-tools'
const {chromium} = createRequire(resolve(tools, 'package.json'))('playwright')
const origin = process.env.EMA_BROWSER_URL || 'http://127.0.0.1:5196'
const {units: authored} = JSON.parse(await readFile(new URL('../../../curriculum/grade-2-v2/pakistan-studies.json', import.meta.url)))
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
  const {subjects} = await api('/grades/2/subjects')
  assert.deepEqual(Object.fromEntries(subjects.map(s => [s.slug, s.unitCount])),
    {islamiyat:7, science:10, english:12, mathematics:13, urdu:10, 'pakistan-studies':8})
  const course = '/courses/' + subjects.find(s => s.slug === 'pakistan-studies').id
  const {units} = await api(course)
  assert.deepEqual(units.map(unit => unit.slug), authored.map(unit => unit.slug))
  async function begin(form, count) {
    const attempt = await api('/assessments/' + form.id + '/attempts', 'POST', {}, 201)
    assert.equal(attempt.questions.length, count)
    assert.ok(attempt.questions.every(q => q.answer === undefined && q.prompt.en && q.prompt.ps))
    return attempt
  }
  async function submit(attempt) {
    const responses = Object.fromEntries(attempt.questions.map(q => [q.id, 'A written observation for teacher review.']))
    const result = await api('/attempts/' + attempt.id + '/submit', 'POST', {responses})
    assert.equal(result.earnedMarks, 0)
    assert.equal(result.pendingMarks, attempt.questions.reduce((sum, q) => sum + q.marks, 0))
  }
  const exams = await api(course + '/examinations')
  assert.equal(exams.length, 2)
  for (const exam of exams) await submit(await begin(exam, 8))
  assert.equal((await api(course)).units[0].completedCount, 0)
  for (const [i, unit] of units.entries()) {
    const path = '/units/' + unit.id
    const {lessons, resources, narrationLanguages} = await api(path)
    assert.equal(lessons.length, 2)
    assert.ok(lessons.every(lesson => lesson.body.en && lesson.body.ps))
    assert.deepEqual([...narrationLanguages].sort(), ['en','ps'])
    assert.deepEqual(await api(path + '/narration'), [])
    const pdfs = resources.filter(r => r.kind === 'notes' || r.kind === 'homework')
    assert.equal(pdfs.length, 16)
    for (const pdf of pdfs) {
      const response = await learner.request.get(origin + pdf.url)
      assert.equal(response.status(), 200)
      assert.equal((await response.body()).subarray(0, 4).toString(), '%PDF')
    }
    const forms = await api(path + '/assessments')
    assert.equal(forms.length, 3)
    const next = units[i + 1]
    const count = 1
    if (next) {
      const nextPath = '/units/' + next.id
      await api(nextPath, 'GET', undefined, 403)
      assert.equal((await learner.request.get(origin + '/api/v2' + nextPath + '/resources/review-notes-en')).status(), 403)
      if (i === 0) {
        const draft = await begin(forms[2], count)
        await api('/attempts/' + draft.id, 'PUT', {responses:{[draft.questions[0].id]:'A draft response.'}})
        await api(nextPath, 'GET', undefined, 403)
        await api('/attempts/' + draft.id, 'DELETE')
        await api(nextPath, 'GET', undefined, 403)
      }
      await submit(await begin(forms[0], count))
      await api(nextPath, 'GET', undefined, 403)
      if (i === 0) {
        await submit(await begin(forms[0], count))
        await api(nextPath, 'GET', undefined, 403)
      }
      await submit(await begin(forms[1], count))
      await api(nextPath)
      assert.equal((await api(course)).units[i].completedCount, 2)
      await api(path)
      console.log('PASS unlocked ' + next.slug)
    } else await begin(forms[0], count)
  }
  const state = await learner.storageState()
  await learner.close()
  console.log('PASS isolated inventory, bilingual downloads, narration fallback API and private teacher-review scoring')

  for (const width of [390, 1440]) {
    const locale = width === 390 ? 'ps' : 'en'
    const context = await browser.newContext({storageState:state,viewport:{width,height:900},hasTouch:width===390})
    const page = await context.newPage()
    for (const [index, unit] of units.entries()) {
      const [activity] = authored[index].activities
      await page.goto(origin + '/units/' + unit.id + '#activities')
      await page.getByRole('button', {name:locale === 'ps' ? 'پښتو' : 'EN', exact:true}).click()
      const game = page.locator('.activity-panel').filter({has:page.getByRole('heading',{name:activity.title[locale],exact:true})})
      const labels = (en, ps) => locale === 'ps' ? ps : en
      async function press(name) {
        const button = game.getByRole('button',{name, exact:true})
        if (width===390) await button.tap()
        else await button.press('Space')
      }
      const diagram = page.locator('#lessons .illustration-grid img')
      await diagram.waitFor()
      await diagram.evaluate(img => img.decode())
      if (index === 0) {
        const map = game.locator('img')
        await map.waitFor()
        await map.evaluate(img => img.decode())
        assert.match(await map.getAttribute('alt'), locale === 'en' ? /Numbered places/ : /شمېرې/)
      }
      assert.equal(await page.locator('html').getAttribute('dir'), locale === 'ps' ? 'rtl' : 'ltr')
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      const first = activity.rounds[0]
      await press(first.choices[0].label[locale])
      await press(labels('Check response','ځواب وګورئ'))
      await game.getByText(labels('Try again.','بیا هڅه وکړئ.'),{exact:true}).waitFor()
      await press(labels('Hint','لارښوونه'))
      await game.getByText(first.hint[locale],{exact:true}).waitFor()
      await press(labels('Undo selection','وروستی ټاکنه بېرته واخلئ'))
      for (const [i, round] of activity.rounds.entries()) {
        for (const [j, id] of round.answer.entries()) {
          const name = round.choices.find(choice => choice.id === id).label[locale]
          if (width === 1440 && i === 0 && j === 0 && activity.type === 'drag-and-drop') {
            await game.getByRole('button',{name,exact:true}).dragTo(game.locator('.activity-sequence'))
          } else await press(name)
        }
        await press(labels('Check response','ځواب وګورئ'))
        await game.getByText(labels('Correct!','سم دی!'),{exact:true}).waitFor()
        await press(labels('Continue','دوام ورکړئ'))
      }
      await game.getByText(labels('Activity complete.','فعالیت بشپړ شو.'),{exact:true}).waitFor()
      await press(labels('Play again','بیا لوبه وکړئ'))
      await game.getByText(first.prompt[locale],{exact:true}).waitFor()
      console.log('PASS seven rounds at ' + width + 'px · ' + unit.slug + ' · ' + locale)
    }
    await context.close()
  }
} finally {
  await browser.close()
}
