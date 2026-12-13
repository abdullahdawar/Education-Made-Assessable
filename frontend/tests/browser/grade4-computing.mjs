import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const origin = process.env.EMA_BROWSER_URL || 'http://127.0.0.1:5198'
const { chromium } = createRequire(resolve(process.env.EMA_PLAYWRIGHT_ROOT, 'package.json'))('playwright')
const { units: [authored] } = JSON.parse(await readFile(
  new URL('../../../curriculum/grade-4-v2/computer-science.json', import.meta.url),
))
const [activity] = authored.activities
const solutions = [[1], [1], [0, 1], [0, 1], [2], [0, 1], [3, 1, 2]]
const browser = await chromium.launch({ executablePath: process.env.EMA_CHROME_PATH })
try {
  for (const width of [390, 768, 1440]) {
    const mobile = width === 390
    const lang = mobile ? 'ps' : 'en'
    const tr = (en, ps) => mobile ? ps : en
    const context = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: mobile })
    async function get(path) {
      const response = await context.request.get(origin + '/api/v2' + path)
      assert.ok(response.ok(), path)
      return response.json()
    }
    const { subjects } = await get('/grades/4/subjects')
    const course = subjects.find(subject => subject.slug === 'computer-science')
    const { units: [unit] } = await get('/courses/' + course.id)
    assert.equal(unit.slug, authored.slug)
    const path = '/units/' + unit.id
    const details = await get(path)
    assert.equal(details.lessons.length, 3)
    for (const language of ['en', 'ps']) {
      assert.equal(details.resources.filter(r => r.language === language && r.kind === 'notes').length, 1)
      assert.equal(details.resources.filter(r => r.language === language && r.kind === 'homework').length, 7)
    }
    const forms = await get(path + '/assessments')
    assert.equal(forms.length, 3)

    const page = await context.newPage()
    await page.goto(origin + path + '#activities')
    await page.getByRole('button', { name: tr('EN', 'پښتو'), exact: true }).click()
    const game = page.locator('.activity-panel').filter({ hasText: activity.title[lang] })
    const command = (name) => game.getByRole('button', { name, exact: true })
    const press = (name) => mobile ? command(name).tap() : command(name).press('Space')
    const run = () => press(tr('Run program', 'پروګرام وچلوئ'))
    const board = game.getByRole('group', { name: tr('Program board', 'د پروګرام تخته') })
    assert.equal(await board.getAttribute('dir'), 'ltr')
    assert.equal(await page.locator('html').getAttribute('dir'), tr('ltr', 'rtl'))
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))

    await press(activity.rounds[0].choices[0].label[lang])
    assert.equal(await command(activity.rounds[0].choices[1].label[lang]).isDisabled(), true)
    await run()
    await game.getByText(tr('Try again.', 'بیا هڅه وکړئ.'), { exact: true }).waitFor()
    await press(tr('Hint', 'لارښوونه'))
    await game.getByText(activity.rounds[0].hint[lang], { exact: true }).waitFor()
    await press(tr('Undo selection', 'وروستی ټاکنه بېرته واخلئ'))

    for (const [index, round] of activity.rounds.entries()) {
      for (const choice of solutions[index]) await press(round.choices[choice].label[lang])
      await run()
      await game.getByText(tr('Correct!', 'سم دی!'), { exact: true }).waitFor()
      const landing = await board.locator('.maze-position .program-cell-number').textContent()
      assert.equal(Number(landing), round.program.goal + 1)
      await press(tr('Continue', 'دوام ورکړئ'))
    }
    await game.getByText(tr('Activity complete.', 'فعالیت بشپړ شو.'), { exact: true }).waitFor()
    await press(tr('Play again', 'بیا لوبه وکړئ'))
    await game.getByText(activity.rounds[0].prompt[lang], { exact: true }).waitFor()
    console.log('PASS seven Computing programs, correction, route display and replay at ' + width + 'px')
    await context.close()
  }
} finally {
  await browser.close()
}
