import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'

const work = 'output/local/grade1-omnivoice'
const candidate = JSON.parse(await readFile(`${work}/next/ready-import.json`, 'utf8'))
const {chromium} = createRequire(resolve('output/local/browser-tools/package.json'))('playwright')
const origin = process.env.EMA_BROWSER_URL || 'http://127.0.0.1:5195'
const targets = {
  mathematics: 'number-names',
  science: 'science-01',
  'pakistan-studies': 'myself',
  islamiyat: 'quran-reading',
}
const digest = data => createHash('sha256').update(data).digest('hex')
const normalized = text => text.replace(/\s+/gu, ' ').trim()
const browser = await chromium.launch({executablePath: process.env.EMA_CHROME_PATH})
try {
  for (const width of [390, 1440]) {
    for (const [subject, slug] of Object.entries(targets)) {
      const session = await browser.newContext({viewport: {width, height: 860}, hasTouch: width < 600})
      try {
        async function request(path, data) {
          const answer = data === undefined
            ? await session.request.get(origin + '/api/v2' + path)
            : await session.request.post(origin + '/api/v2' + path, {data, headers: {Origin: origin}})
          assert.ok(answer.ok(), `${answer.status()} ${path}`)
          return answer.json()
        }
        const {subjects} = await request('/grades/1/subjects')
        const course = subjects.find(item => item.slug === subject)
        const {units} = await request(`/courses/${course.id}`)
        const target = units.findIndex(unit => unit.slug === slug)
        assert.ok(target >= 0)
        for (const unit of units.slice(0, target)) {
          const tests = await request(`/units/${unit.id}/assessments`)
          for (const test of tests.slice(0, 2)) {
            const attempt = await request(`/assessments/${test.id}/attempts`, {})
            const q = attempt.questions[0]
            const answer = q.type === 'multiple_choice' ? q.options[0].id : q.type === 'true_false' ? 'true' : '1'
            await request(`/attempts/${attempt.id}/submit`, {responses: {[q.id]: answer}})
          }
        }
        const expected = candidate.units.find(unit => unit.subject === subject && unit.slug === slug)
        const observed = await request(`/units/${units[target].id}`)
        assert.deepEqual(observed.lessons.map(lesson => lesson.body.ps), expected.lessons.map(lesson => lesson.body.ps))
        assert.deepEqual(observed.lessons.map(lesson => lesson.body.en), expected.lessons.map(lesson => lesson.body.en))
        const expectedPdf = expected.resources.find(resource => resource.language === 'ps' && resource.kind === 'notes')
        assert.match(expectedPdf.path, /^resources\/grade1-omnivoice\//)
        const publicPdf = observed.resources.find(resource => resource.id === expectedPdf.id)
        const response = await session.request.get(origin + publicPdf.url)
        assert.ok(response.ok())
        assert.equal(digest(await response.body()), digest(await readFile('output/local/grade1-review/' + expectedPdf.path)))

        const page = await session.newPage()
        await page.goto(origin + `/units/${observed.id}#lessons`)
        await page.getByRole('button', {name: 'پښتو', exact: true}).click()
        assert.equal(await page.locator('html').getAttribute('dir'), 'rtl')
        const paragraphs = await page.locator('#lessons article p').allTextContents()
        assert.deepEqual(paragraphs.map(normalized),
          expected.lessons.flatMap(lesson => lesson.body.ps.split(/\n\s*\n/).filter(Boolean)).map(normalized))
        await page.locator(`#homework a[href="${publicPdf.url}"]`).waitFor()
        console.log(`PASS ${width}px ${subject}: live Pashto content and exact revised PDF bytes`)
      } finally {
        await session.close()
      }
    }
  }
} finally {
  await browser.close()
}
