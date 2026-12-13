import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'

const tools = process.env.EMA_PLAYWRIGHT_ROOT
const {chromium} = createRequire(resolve(tools, 'package.json'))('playwright')
const origin = process.env.EMA_BROWSER_URL || 'http://127.0.0.1:5197'
const {units: authored} = JSON.parse(await readFile(new URL('../../../curriculum/grade-3-v2/mathematics.json', import.meta.url)))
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
  const {subjects} = await api('/grades/3/subjects')
  const course = '/courses/' + subjects.find(subject => subject.slug === 'mathematics').id
  const {units} = await api(course)
  assert.deepEqual(units.map(unit => unit.slug), authored.map(unit => unit.slug))
  const next = '/units/' + units[1].id
  async function locked() {
    await api(next, 'GET', undefined, 403)
    const pdf = await learner.request.get(origin + '/api/v2' + next + '/resources/review-notes-en')
    assert.equal(pdf.status(), 403)
    await api(next + '/assessments', 'GET', undefined, 403)
  }
  await locked()
  const path = '/units/' + units[0].id
  const {lessons, resources} = await api(path)
  assert.equal(lessons.length, 3)
  assert.ok(lessons.every(lesson => lesson.body.en && lesson.body.ps))
  assert.deepEqual(await api(path + '/narration'), [])
  const pdfs = resources.filter(resource => ['notes', 'homework'].includes(resource.kind))
  assert.equal(pdfs.length, 16)
  for (const pdf of pdfs) {
    const response = await learner.request.get(origin + pdf.url)
    assert.equal(response.status(), 200)
    assert.equal((await response.body()).subarray(0, 4).toString(), '%PDF')
  }
  const forms = await api(path + '/assessments')
  assert.equal(forms.length, 3)
  const draft = await api('/assessments/' + forms[2].id + '/attempts', 'POST', {}, 201)
  await api('/attempts/' + draft.id, 'PUT', {responses:{[draft.questions[0].id]:'1'}})
  await locked()
  await api('/attempts/' + draft.id, 'DELETE')
  await locked()
  for (const [index, form] of [forms[0], forms[0], forms[1]].entries()) {
    const attempt = await api('/assessments/' + form.id + '/attempts', 'POST', {}, 201)
    assert.equal(attempt.questions.length, 4)
    assert.ok(attempt.questions.every(question => question.answer === undefined && question.prompt.en && question.prompt.ps))
    const reasoning = attempt.questions.find(question => question.type === 'long_answer')
    const responses = Object.fromEntries(attempt.questions.map(question => [question.id, '0']))
    responses[reasoning.id] = 'I would show the places and explain my answer.'
    const scored = await api('/attempts/' + attempt.id + '/submit', 'POST', {responses})
    assert.equal(scored.earnedMarks, 0)
    assert.equal(scored.pendingMarks, reasoning.marks)
    if (index < 2) await locked()
  }
  const second = await api(next)
  assert.equal(second.lessons.length, 3)
  assert.equal(second.resources.filter(resource => ['notes', 'homework'].includes(resource.kind)).length, 16)
  assert.equal((await api(next + '/assessments')).length, 3)
  await api(path)
  console.log('PASS exactly two distinct final submissions unlock Unit 2')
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
