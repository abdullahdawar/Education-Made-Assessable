import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'

const tools = process.env.EMA_PLAYWRIGHT_ROOT
const {chromium} = createRequire(resolve(tools, 'package.json'))('playwright')
const grade = Number(process.env.EMA_BROWSER_GRADE || 3)
assert.ok([3, 4, 5, 6].includes(grade))
const origin = process.env.EMA_BROWSER_URL || 'http://127.0.0.1:5197'
const subjectSlug = process.argv[2] || 'mathematics'
assert.ok(['mathematics', 'science', 'islamiyat', 'pakistan-studies', 'computer-science'].includes(subjectSlug))
const {units: authored} = JSON.parse(await readFile(new URL(`../../../curriculum/grade-${grade}-v2/${subjectSlug}.json`, import.meta.url)))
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
  const course = '/courses/' + subjects.find(subject => subject.slug === subjectSlug).id
  const {units} = await api(course)
  assert.deepEqual(units.map(unit => unit.slug), authored.map(unit => unit.slug))
  async function locked(path) {
    await api(path, 'GET', undefined, 403)
    const pdf = await learner.request.get(origin + '/api/v2' + path + '/resources/review-notes-en')
    assert.equal(pdf.status(), 403)
    await api(path + '/assessments', 'GET', undefined, 403)
  }
  async function begin(form) {
    const attempt = await api('/assessments/' + form.id + '/attempts', 'POST', {}, 201)
    assert.ok(attempt.questions.length)
    assert.ok(attempt.questions.every(question => question.answer === undefined && question.prompt.en && question.prompt.ps))
    return attempt
  }
  function sampleResponse(question) {
    if (question.options?.length) return question.options[0].id
    if (question.type === 'true_false') return 'true'
    if (question.type === 'long_answer') return 'I would give an example to explain my reasoning.'
    return '0'
  }
  async function submit(form) {
    const attempt = await begin(form)
    const responses = Object.fromEntries(attempt.questions.map(question =>
      [question.id, sampleResponse(question)]))
    const marks = attempt.questions.filter(question => question.type === 'long_answer')
      .reduce((total, question) => total + question.marks, 0)
    const result = await api('/attempts/' + attempt.id + '/submit', 'POST', {responses})
    assert.equal(result.pendingMarks, marks)
  }
  const exams = await api(course + '/examinations')
  if (process.env.EMA_FULL_COURSE === '1') assert.equal(exams.length, 2)
  if (units.length > 1) {
    const firstLock = '/units/' + units[1].id
    for (const exam of exams) {
      await locked(firstLock)
      await submit(exam)
      await locked(firstLock)
    }
  }
  for (const [index, unit] of units.entries()) {
    const path = '/units/' + unit.id
    const {lessons, resources} = await api(path)
    assert.equal(lessons.length, authored[index].lessons.length)
    assert.ok(lessons.every(lesson => lesson.body.en && lesson.body.ps))
    if (subjectSlug === 'islamiyat') assert.deepEqual(await api(path + '/narration'), [])
    const pdfs = resources.filter(resource => ['notes', 'homework'].includes(resource.kind))
    assert.equal(pdfs.length, 16)
    for (const pdf of pdfs) {
      const response = await learner.request.get(origin + pdf.url)
      assert.equal(response.status(), 200)
      assert.equal((await response.body()).subarray(0, 4).toString(), '%PDF')
    }
    const forms = await api(path + '/assessments')
    assert.equal(forms.length, 3)
    const next = units[index + 1]
    if (!next) {
      for (const form of forms) await begin(form)
      continue
    }
    const nextPath = '/units/' + next.id
    await locked(nextPath)
    if (index === 0) {
      const draft = await begin(forms[2])
      await api('/attempts/' + draft.id, 'PUT', {responses:{[draft.questions[0].id]:sampleResponse(draft.questions[0])}})
      await locked(nextPath)
      await api('/attempts/' + draft.id, 'DELETE')
      await locked(nextPath)
    }
    await submit(forms[0])
    await locked(nextPath)
    if (index === 0) {
      await submit(forms[0])
      await locked(nextPath)
    }
    await submit(forms[1])
    await api(nextPath)
    await api(path)
    console.log('PASS two distinct submissions unlock ' + next.slug)
  }
  const state = await learner.storageState()
  await learner.close()
  console.log('PASS isolated inventory, bilingual downloads and private teacher-review scoring')

  await Promise.all((grade === 3 ? [390, 1440] : [390, 768, 1440]).map(async width => {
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
      await diagram.waitFor({state:'attached'})
      await diagram.evaluate(async img => {
        img.scrollIntoView()
        await img.decode()
      })
      await diagram.waitFor()
      assert.equal(await page.locator('html').getAttribute('dir'), locale === 'ps' ? 'rtl' : 'ltr')
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      const first = activity.rounds[0]
      const incorrect = first.choices.find(choice => choice.id !== [first.answer].flat()[0])
      await press(incorrect.label[locale])
      await press(labels('Check response','ځواب وګورئ'))
      await game.getByText(labels('Try again.','بیا هڅه وکړئ.'),{exact:true}).waitFor()
      await press(labels('Hint','لارښوونه'))
      await game.getByText(first.hint[locale],{exact:true}).waitFor()
      if (Array.isArray(first.answer)) await press(labels('Undo selection','وروستی ټاکنه بېرته واخلئ'))
      for (const [i, round] of activity.rounds.entries()) {
        for (const [j, id] of [round.answer].flat().entries()) {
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
  }))
} finally {
  await browser.close()
}
