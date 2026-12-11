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
      const api = async (path, data) => {
        const response = data === undefined ? await context.request.get(origin + '/api/v2' + path)
          : await context.request.post(origin + '/api/v2' + path, {data, headers: {Origin: origin}})
        assert.ok(response.ok(), `${path} ${response.status()}`)
        return response.json()
      }
      const {subjects} = await api('/grades/2/subjects')
      const {units} = await api(`/courses/${subjects.find(item => item.slug === 'mathematics').id}`)
      const unit = units.find(item => item.slug === 'place-value-workshop')
      const page = await context.newPage()
      await page.goto(origin + `/units/${unit.id}#activities`)
      const game = page.locator('.place-value-workshop')
      await game.getByRole('button', {name: 'Check my build'}).click()
      await game.getByRole('status').getByText(/Check both groups/).waitFor()
      await game.getByRole('button', {name: 'Hint', exact: true}).click()
      await game.getByRole('status').getByText(/Count bundles by ten/).waitFor()
      await game.getByRole('button', {name: 'Reset round'}).click()
      const action = async (name, count) => {
        const button = game.getByRole('button', {name, exact: true})
        for (let i = 0; i < count; i++) {
          if (width === 390) await button.tap()
          else await button.press('Space')
        }
      }
      const solutions = [
        [['Add Tens', 2], ['Add Ones', 4]],
        [['Add Tens', 3]],
        [['Add Tens', 1]],
        [['Trade ten ones', 1]],
        [['Remove Tens', 6], ['Add Ones', 6]],
        [['Trade ten ones', 1]],
        [['Add Tens', 9], ['Add Ones', 4]],
      ]
      for (const moves of solutions) {
        for (const [button, count] of moves) await action(button, count)
        await game.getByRole('button', {name: 'Check my build'}).click()
        await game.getByRole('status').getByText(/Correct/).waitFor()
        await game.getByRole('button', {name: 'Continue'}).click()
      }
      await game.getByRole('status').getByText('You finished all seven rounds.').waitFor()
      await game.getByRole('button', {name: 'Play again'}).click()
      await page.getByRole('button', {name: 'پښتو', exact: true}).click()
      assert.equal(await page.locator('html').getAttribute('dir'), 'rtl')
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await game.getByRole('heading', {name: 'د لسګونو کارځای'}).waitFor()

      const content = await api(`/units/${unit.id}`)
      for (const language of ['en', 'ps']) {
        assert.equal(content.resources.filter(resource => resource.kind === 'homework' && resource.language === language).length, 7)
        const notes = content.resources.find(resource => resource.kind === 'notes' && resource.language === language)
        const pdf = await context.request.get(origin + notes.url)
        assert.equal(pdf.status(), 200)
        assert.equal((await pdf.body()).subarray(0, 4).toString(), '%PDF')
      }
      const tests = await api(`/units/${unit.id}/assessments`)
      assert.equal(tests.length, 3)
      for (const test of tests) {
        const attempt = await api(`/assessments/${test.id}/attempts`, {})
        assert.equal(attempt.questions.length, 3)
        assert.ok(attempt.questions.every(question => !('answer' in question) && !('rubric' in question)))
        assert.equal(attempt.questions[2].type, 'long_answer')
      }
      console.log(`PASS ${width}px · seven interactive rounds, RTL, PDFs and three protected assessments`)
    } finally { await context.close() }
  }
} finally { await browser.close() }
