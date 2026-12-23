import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const origin = process.env.EMA_BROWSER_URL || 'http://127.0.0.1:5616'
assert.ok(['http://127.0.0.1:5616', 'http://127.0.0.1:5626'].includes(origin))
const { chromium } = createRequire(resolve(process.env.EMA_PLAYWRIGHT_ROOT, 'package.json'))('playwright')
const browser = await chromium.launch({ executablePath: process.env.EMA_CHROME_PATH })

function responseFor(question) {
  if (question.options?.length) return question.options[0].id
  if (question.type === 'true_false') return 'true'
  return question.type === 'long_answer' ? 'I can explain my reasoning with an example.' : '0'
}

async function courseSmoke(grade, subject, context) {
  async function api(path, method = 'GET', data, status = 200) {
    const response = await context.request.fetch(origin + '/api/v2' + path, {
      method, data, headers: method === 'GET' ? {} : { Origin: origin },
    })
    assert.equal(response.status(), status, path)
    const text = await response.text()
    assert.doesNotMatch(text, /"(?:rubric|fingerprint)"\s*:/u)
    return JSON.parse(text)
  }

  const course = '/courses/' + subject.id
  const { units } = await api(course)
  assert.ok(units.length >= 2, subject.slug)
  const first = '/units/' + units[0].id
  const next = '/units/' + units[1].id
  const { lessons, resources } = await api(first)
  assert.ok(lessons.length)
  const notes = resources.find(r => r.kind === 'notes')
  assert.ok(notes)
  const pdf = await context.request.get(origin + notes.url)
  assert.equal(pdf.status(), 200)
  assert.equal((await pdf.body()).subarray(0, 5).toString(), '%PDF-')
  await api(next, 'GET', undefined, 403)
  await api(next + '/narration', 'GET', undefined, 403)
  const forms = await api(first + '/assessments')
  const papers = await api(course + '/examinations')
  if (grade === 1) {
    assert.deepEqual(forms, [])
    assert.deepEqual(papers, [])
    return
  }
  assert.equal(papers.length, 2)
  assert.equal(forms.length, 3)
  for (const [index, form] of forms.slice(0, 2).entries()) {
    const attempt = await api('/assessments/' + form.id + '/attempts', 'POST', {}, 201)
    assert.ok(attempt.questions.length)
    assert.ok(attempt.questions.every(q => q.answer === undefined))
    const responses = Object.fromEntries(attempt.questions.map(q => [q.id, responseFor(q)]))
    await api('/attempts/' + attempt.id + '/submit', 'POST', { responses })
    await api(next, 'GET', undefined, index === 0 ? 403 : 200)
  }
}

try {
  const navigator = await browser.newContext()
  const page = await navigator.newPage()
  for (const grade of [1, 2, 3, 4, 5, 6]) {
    const response = await navigator.request.get(origin + '/api/v2/grades/' + grade + '/subjects')
    assert.ok(response.ok())
    const { subjects } = await response.json()
    assert.equal(subjects.length, grade <= 3 ? 6 : 7)
    await page.goto(origin + '/grades/' + grade)
    await page.locator('a[href^="/courses/"]').first().waitFor()
    for (const subject of subjects) {
      const context = await browser.newContext()
      try {
        await courseSmoke(grade, subject, context)
        console.log('PASS Grade ' + grade + ' · ' + subject.slug)
      } finally {
        await context.close()
      }
    }
  }
} finally {
  await browser.close()
}
