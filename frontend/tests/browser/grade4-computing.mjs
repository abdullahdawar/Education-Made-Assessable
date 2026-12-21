import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const origin = process.env.EMA_BROWSER_URL || 'http://127.0.0.1:5198'
const { chromium } = createRequire(resolve(process.env.EMA_PLAYWRIGHT_ROOT, 'package.json'))('playwright')
const { units: authored } = JSON.parse(await readFile(
  new URL('../../../curriculum/grade-4-v2/computer-science.json', import.meta.url),
))
const solutions = {
  'first-programs-and-loops': [[1], [1], [0, 1], [0, 1], [2], [0, 1], [3, 1, 2]],
  'trace-test-and-repair': [[1, 0], [2, 3], [1, 0], [1, 2], [0, 1], [1, 0], [2, 0]],
}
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
    const { units } = await get('/courses/' + course.id)
    assert.deepEqual(units.map(unit => unit.slug), authored.map(unit => unit.slug))
    async function submit(form) {
      const headers = { Origin: origin }
      const begun = await context.request.post(origin + '/api/v2/assessments/' + form.id + '/attempts', { data: {}, headers })
      assert.equal(begun.status(), 201)
      const attempt = await begun.json()
      assert.ok(attempt.questions.every(q => !('answer' in q) && !('rubric' in q)))
      const responses = Object.fromEntries(attempt.questions.map(q => [q.id, q.type === 'long_answer' ? 'Trace each move.' : '1']))
      const submitted = await context.request.post(origin + '/api/v2/attempts/' + attempt.id + '/submit', { data: { responses }, headers })
      assert.ok(submitted.ok())
      const result = await submitted.json()
      assert.equal(result.pendingMarks, attempt.questions.filter(q => q.type === 'long_answer').reduce((marks, q) => marks + q.marks, 0))
    }
    if (process.env.EMA_FULL_COURSE === '1') {
      const exams = await get('/courses/' + course.id + '/examinations')
      assert.equal(exams.length, 2)
      assert.equal(new Set(exams.map(exam => exam.id)).size, 2)
      const nextPath = origin + '/api/v2/units/' + units[1].id
      for (const exam of exams) {
        assert.equal((await context.request.get(nextPath)).status(), 403)
        await submit(exam)
        assert.equal((await context.request.get(nextPath)).status(), 403)
      }
      console.log('PASS two Computing review papers preserve progression at ' + width + 'px')
    }
    for (const [unitIndex, unit] of units.entries()) {
      const [activity] = authored[unitIndex].activities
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
      if (activity.rounds[0].program.maxBlocks === 1) assert.equal(await command(activity.rounds[0].choices[1].label[lang]).isDisabled(), true)
      await run()
      const retry = unitIndex === 0 ? tr('Try again.', 'بیا هڅه وکړئ.') : tr('The robot hit a boundary or a blocked cell.', 'روبوټ له پولې یا بند ځای سره ولګېد.')
      await game.getByText(retry, { exact: true }).waitFor()
      await press(tr('Hint', 'لارښوونه'))
      await game.getByText(activity.rounds[0].hint[lang], { exact: true }).waitFor()
      await press(tr('Undo selection', 'وروستی ټاکنه بېرته واخلئ'))

      for (const [index, round] of activity.rounds.entries()) {
        for (const choice of solutions[unit.slug][index]) await press(round.choices[choice].label[lang])
        await run()
        await game.getByText(tr('Correct!', 'سم دی!'), { exact: true }).waitFor()
        const landing = await board.locator('.maze-position .program-cell-number').textContent()
        assert.equal(Number(landing), round.program.goal + 1)
        await press(tr('Continue', 'دوام ورکړئ'))
      }
      await game.getByText(tr('Activity complete.', 'فعالیت بشپړ شو.'), { exact: true }).waitFor()
      await press(tr('Play again', 'بیا لوبه وکړئ'))
      await game.getByText(activity.rounds[0].prompt[lang], { exact: true }).waitFor()
      console.log('PASS seven Computing programs, correction, route display and replay at ' + width + 'px · ' + unit.slug)
      if (units[unitIndex + 1]) {
        const nextPath = origin + '/api/v2/units/' + units[unitIndex + 1].id
        for (const form of [forms[0], forms[0], forms[1]]) {
          assert.equal((await context.request.get(nextPath)).status(), 403)
          await submit(form)
        }
        assert.equal((await context.request.get(nextPath)).status(), 200)
      }
      await page.close()
    }
    await context.close()
  }
} finally {
  await browser.close()
}
