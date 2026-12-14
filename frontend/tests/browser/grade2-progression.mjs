import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const root = process.env.EMA_PLAYWRIGHT_ROOT || '../Education-Made-Assessable-platform-v2/output/local/browser-tools'
const { chromium } = createRequire(resolve(root, 'package.json'))('playwright')
const origin = process.env.EMA_BROWSER_URL || 'http://127.0.0.1:5196'
const browser = await chromium.launch({executablePath: process.env.EMA_CHROME_PATH})
try {
  for (const width of [390, 1440]) {
    const context = await browser.newContext({viewport: {width, height: 900}, hasTouch: width === 390})
    try {
      async function api(path, method = 'GET', data, status = 200) {
        const response = await context.request.fetch(origin + '/api/v2' + path, {
          method, data, headers: method === 'GET' ? {} : {Origin: origin},
        })
        assert.equal(response.status(), status, path)
        return response.json()
      }
      const {subjects} = await api('/grades/2/subjects')
      const coursePath = `/courses/${subjects.find(row => row.slug === 'mathematics').id}`
      const {units: [first, next]} = await api(coursePath)
      assert.equal(first.availability, 'available')
      assert.equal(next.slug, 'number-trail')
      const locked = async () => {
        assert.equal((await api(coursePath)).units[1].availability, 'locked')
        await api(`/units/${next.id}`, 'GET', undefined, 403)
        const pdf = await context.request.get(origin + `/api/v2/units/${next.id}/resources/review-notes-ps`)
        assert.equal(pdf.status(), 403)
      }
      await locked()
      const tests = await api(`/units/${first.id}/assessments`)
      assert.equal(tests.length, 3)
      const start = i => api(`/assessments/${tests[i].id}/attempts`, 'POST', {}, 201)
      const response = attempt => ({responses: {[attempt.questions[0].id]: '1'}})
      const submit = attempt => api(`/attempts/${attempt.id}/submit`, 'POST', response(attempt))
      const firstAttempt = await start(0)
      assert.ok(firstAttempt.questions.every(q => !('answer' in q) && !('rubric' in q)))
      await api(`/attempts/${firstAttempt.id}`, 'PUT', response(firstAttempt))
      await locked()
      await api(`/attempts/${firstAttempt.id}`, 'DELETE')
      await locked()
      const submission = await submit(await start(0))
      assert.equal(submission.state, 'submitted')
      await locked()
      await submit(await start(0))
      await locked()
      await submit(await start(1))
      const advanced = await api(coursePath)
      assert.equal(advanced.units[0].availability, 'completed')
      assert.equal(advanced.units[0].completedCount, 2)
      assert.equal(advanced.units[1].availability, 'available')
      await api(`/units/${first.id}`)
      const grade2Unit = await api(`/units/${next.id}`)
      assert.equal(grade2Unit.lessons.length, 3)
      assert.equal((await api(`/units/${next.id}/assessments`)).length, 3)
      for (const lang of ['en', 'ps']) {
        assert.equal(grade2Unit.resources.filter(r => r.kind === 'homework' && r.language === lang).length, 7)
        const notes = grade2Unit.resources.find(r => r.kind === 'notes' && r.language === lang)
        assert.equal((await context.request.get(origin + notes.url)).status(), 200)
      }
      const page = await context.newPage()
      await page.goto(origin + `/units/${next.id}#activities`)
      const game = page.locator('.number-trail')
      const click = async name => {
        const button = game.getByRole('button', {name, exact: true})
        if (width === 390) await button.tap()
        else await button.press('Space')
      }
      for (const card of [57, 35, 42]) await click(String(card))
      await click('Check the trail')
      await game.getByRole('status').getByText(/Try again/).waitFor()
      await click('Hint')
      await game.getByRole('status').getByText(/Compare tens first/).waitFor()
      await click('Reset round')
      for (const solution of [[35,42,57],[61,64,69],[83,82,38,32],[50],[20],[70],[100]]) {
        for (const card of solution) await click(String(card))
        await click('Check the trail')
        await game.getByRole('status').getByText(/Correct/).waitFor()
        await click('Continue')
      }
      await game.getByRole('status').getByText(/all seven rounds/).waitFor()
      await click('Play again')
      await page.getByRole('button', {name: 'پښتو', exact: true}).click()
      await game.getByRole('heading', {name: 'د شمیرو لاره'}).waitFor()
      assert.equal(await page.locator('html').getAttribute('dir'), 'rtl')
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      console.log(`PASS ${width}px · draft, abandon, repeated submissions, optional third test, resource lock, game and RTL`)
    } finally { await context.close() }
  }
} finally { await browser.close() }
