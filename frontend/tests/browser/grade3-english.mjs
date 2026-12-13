import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'

const tools = process.env.EMA_PLAYWRIGHT_ROOT
const {chromium} = createRequire(resolve(tools, 'package.json'))('playwright')
const grade = Number(process.env.EMA_BROWSER_GRADE || 3)
assert.ok([3, 4, 5, 6].includes(grade))
const origin = process.env.EMA_BROWSER_URL || 'http://127.0.0.1:5197'
const {units: authored} = JSON.parse(await readFile(new URL(`../../../curriculum/grade-${grade}-v2/english.json`, import.meta.url)))
const browser = await chromium.launch({executablePath: process.env.EMA_CHROME_PATH})
try {
  const learner = await browser.newContext()
  async function api(path, method = 'GET', data, expected = 200) {
    const send = () => learner.request.fetch(origin + '/api/v2' + path, {
      method, data, headers: method === 'GET' ? {} : {Origin: origin},
    })
    let response = await send()
    if (response.status() === 429) {
      await delay((Number(response.headers()['retry-after']) + 1) * 1000)
      response = await send()
    }
    assert.equal(response.status(), expected, path)
    const body = await response.text()
    assert.doesNotMatch(body, /"(?:rubric|fingerprint)"\s*:/u)
    return JSON.parse(body)
  }
  async function begin(form) {
    const attempt = await api('/assessments/' + form.id + '/attempts', 'POST', {}, 201)
    assert.ok(attempt.questions.every(question => question.answer === undefined && question.prompt.en && !question.prompt.ps))
    return attempt
  }
  async function submit(attempt) {
    const responses = Object.fromEntries(attempt.questions.map(q => [q.id, q.options?.[0]?.id ?? '0']))
    const result = await api('/attempts/' + attempt.id + '/submit', 'POST', {responses})
    assert.equal(result.pendingMarks, attempt.questions.filter(q => q.type === "long_answer").reduce((sum, q) => sum + q.marks, 0))
  }
  const {subjects} = await api('/grades/' + grade + '/subjects')
  const course = '/courses/' + subjects.find(s => s.slug === 'english').id
  const {units} = await api(course)
  assert.deepEqual(units.map(u => u.slug), authored.map(u => u.slug))
  const exams = await api(course + '/examinations')
  if (grade === 3 || process.env.EMA_FULL_COURSE === '1') assert.equal(exams.length, 2)
  for (const exam of exams) {
    const attempt = await begin(exam)
    if (grade === 3) assert.equal(attempt.questions.length, 12)
    await submit(attempt)
  }
  assert.equal((await api(course)).units[0].completedCount, 0)
  for (const [i, unit] of units.entries()) {
    const content = await api('/units/' + unit.id)
    assert.equal(content.lessons.length, authored[i].lessons.length)
    assert.ok(content.lessons.every(lesson => lesson.body.en && !lesson.body.ps))
    const documents = content.resources.filter(r => ['notes', 'homework'].includes(r.kind))
    assert.equal(documents.length, 8)
    for (const document of documents) {
      assert.equal(document.language, 'en')
      const response = await learner.request.get(origin + document.url)
      assert.equal(response.status(), 200)
      assert.equal((await response.body()).subarray(0, 4).toString(), '%PDF')
    }
    const forms = await api('/units/' + unit.id + '/assessments')
    assert.equal(forms.length, 3)
    const next = units[i + 1]
    if (!next) {
      if (grade >= 4) {
        for (const form of forms) await submit(await begin(form))
      }
      continue
    }
    const nextPath = '/units/' + next.id
    await api(nextPath, 'GET', undefined, 403)
    const lockedNote = await learner.request.get(origin + '/api/v2' + nextPath + '/resources/review-notes-en')
    assert.equal(lockedNote.status(), 403)
    const first = await begin(forms[0])
    if (i === 0) await api(nextPath, 'GET', undefined, 403) // Abandoned attempt is insufficient.
    await submit(first)
    await api(nextPath, 'GET', undefined, 403)
    if (i === 0) {
      await submit(await begin(forms[0]))
      await api(nextPath, 'GET', undefined, 403)
      const second = await begin(forms[1])
      await api(nextPath, 'GET', undefined, 403)
      await submit(second)
    } else await submit(await begin(forms[1]))
    assert.equal((await api(course)).units[i].completedCount, 2)
    await api(nextPath)
    await api('/units/' + unit.id)
    console.log('PASS progression from ' + unit.slug)
  }
  const state = await learner.storageState()
  await learner.close()
  for (const width of grade === 3 ? [390, 1440] : [390, 768, 1440]) {
    const context = await browser.newContext({storageState: state, viewport: {width, height: 900}, hasTouch: width === 390})
    const page = await context.newPage()
    for (const [i, unit] of units.entries()) {
      const activity = authored[i].activities[0]
      await page.goto(origin + '/units/' + unit.id + '#activities')
      await page.getByRole('button', {name: 'EN', exact: true}).click()
      const game = page.locator('.activity-panel').filter({has: page.getByRole('heading', {name: activity.title.en, exact: true})})
      async function press(name) {
        const button = game.getByRole('button', {name, exact: true})
        if (width === 390) await button.tap()
        else await button.press('Space')
      }
      const first = activity.rounds[0]
      const distractor = first.choices.find(choice => choice.id !== [first.answer].flat()[0])
      await press(distractor.label.en)
      await press('Check response')
      await game.getByText('Try again.', {exact: true}).waitFor()
      await press('Hint')
      await game.getByText(first.hint.en, {exact: true}).waitFor()
      if (Array.isArray(first.answer)) await press('Undo selection')
      for (const round of activity.rounds) {
        for (const id of [round.answer].flat()) await press(round.choices.find(c => c.id === id).label.en)
        await press('Check response')
        await game.getByText('Correct!', {exact: true}).waitFor()
        await press('Continue')
      }
      await game.getByText('Activity complete.', {exact: true}).waitFor()
      await press('Play again')
      if (width === 1440) await game.getByRole('button', {name: 'Hint', exact: true}).click()
      await page.getByRole('button', {name: 'پښتو', exact: true}).click()
      await game.getByRole('heading', {name: activity.title.en, exact: true}).waitFor()
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      console.log('PASS ' + width + 'px · ' + unit.slug)
    }
    await context.close()
  }
} finally {
  await browser.close()
}
