import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const origin = process.env.EMA_BROWSER_URL || 'http://127.0.0.1:5187'
const tools = resolve(process.env.EMA_PLAYWRIGHT_ROOT || 'output/local/browser-tools')
const test = createRequire(resolve(tools, 'package.json'))('playwright')
const screenshots = resolve(process.env.EMA_SCREENSHOTS_DIR || 'output/local/grade1-review/screenshots')
const engines = (process.env.EMA_BROWSER_ENGINES || 'chromium').split(',')
const widths = (process.env.EMA_BROWSER_WIDTHS || '390,1440').split(',').map(Number)
const selected = process.env.EMA_REVIEW_SUBJECTS?.split(',')
await mkdir(screenshots, { recursive: true })

const parse = async response => {
  assert.ok(response.ok(), response.status() + ' ' + response.url())
  const source = await response.text()
  if (/assessment|examination|attempt/.test(response.url())) assert.ok(!/"(?:answer|rubric|fingerprint)":/.test(source), 'private assessment data leaked')
  return JSON.parse(source)
}

for (const engine of engines) {
  const browser = await test[engine].launch(engine === 'chromium' ? { executablePath: process.env.EMA_CHROME_PATH } : {})
  try {
    for (const width of widths) {
      const session = await browser.newContext({ viewport: { width, height: 860 }, acceptDownloads: true, hasTouch: width < 600 })
      const get = async path => parse(await session.request.get(origin + '/api/v2' + path))
      const post = async (path, data) => parse(await session.request.post(origin + '/api/v2' + path, { data, headers: { Origin: origin } }))
      const page = await session.newPage()
      const errors = []
      page.on('pageerror', failure => errors.push(String(failure)))
      await page.goto(origin + '/grades/1')
      await page.locator('.subject-grid li').last().waitFor()
      assert.equal(await page.locator('.subject-grid li').count(), 6)
      if (engine === 'chromium') await page.screenshot({ path:resolve(screenshots,`grade-1-${width}.png`) })
      const { subjects } = await get('/grades/1/subjects')

      async function submit(assessment) {
        const attempt = await post(`/assessments/${assessment.id}/attempts`, {})
        const question = attempt.questions[0]
        const response = question.type === 'multiple_choice' ? question.options[0].id
          : question.type === 'true_false' ? 'true' : '1'
        const result = await post(`/attempts/${attempt.id}/submit`, { responses:{[question.id]:response} })
        assert.equal(result.state, 'submitted')
      }

      for (const subject of subjects.filter(item=>!selected || selected.includes(item.slug))) {
        await session.clearCookies()
        let course = await get(`/courses/${subject.id}`)
        const [first, next] = course.units.filter(unit => unit.availability !== 'incomplete')
        assert.equal(first?.availability, 'available', subject.slug)
        assert.equal(next?.availability, 'locked', subject.slug)
        assert.equal((await session.request.get(origin + `/api/v2/units/${next.id}`)).status(), 403)
        await page.goto(origin + `/units/${first.id}#lessons`)
        await page.locator('#lessons article p').first().waitFor()
        const initialNotes = await page.locator('#lessons article p').first().innerText()
        await page.getByRole('button',{name:'پښتو',exact:true}).click()
        assert.equal(await page.locator('html').getAttribute('dir'),'rtl')
        assert.notEqual(await page.locator('#lessons article p').first().innerText(), initialNotes)
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        const worksheets = page.locator('#homework ul').last().locator('a')
        assert.equal(await worksheets.count(),7)
        const href = await worksheets.first().getAttribute('href')
        const pdf = await session.request.get(origin+href)
        assert.match(pdf.headers()['content-type'], /^application\/pdf/)
        assert.equal((await pdf.body()).subarray(0,4).toString(),'%PDF')
        await page.locator('#activities h3').first().waitFor()
        if (engine === 'chromium') {
          await page.locator('#lessons').scrollIntoViewIfNeeded()
          await page.screenshot({path:resolve(screenshots,`${subject.slug}-${width}-rtl.png`)})
        }
        await page.getByRole('button',{name:'EN',exact:true}).click()
        const unitContent = await get(`/units/${first.id}`)
        const exercise = unitContent.activities.find(activity => activity.type !== 'specialized')
        const round = exercise?.rounds?.[0]
        if (round && round.answer) {
          const guide = page.locator('.activity-panel').filter({ has: page.getByRole('heading', { name: exercise.title.en, exact: true }) })
          const correct = Array.isArray(round.answer) ? round.answer : [round.answer]
          for (const value of correct) {
            const option = round.choices?.find(item => item.id === value)
            if (option) {
              const choice = guide.getByRole('button',{ name: option.label.en, exact: true })
              if (width < 600) await choice.tap()
              else await choice.press('Space')
            } else if (exercise.type === 'true-false') {
              await guide.getByRole('button', { name:value === 'true' ? 'True' : 'False', exact:true }).click()
            } else {
              await guide.getByLabel('Your response').fill(value)
            }
          }
          await guide.getByRole('button', { name:'Check response', exact:true }).click()
          await guide.getByText('Correct!', { exact:true }).waitFor()
        }
        const tests = await get(`/units/${first.id}/assessments`)
        const exams = await get(`/courses/${subject.id}/examinations`)
        assert.equal(tests.length,3)
        assert.equal(exams.length,2)
        await submit(exams[0])
        await submit(exams[1])
        assert.equal((await get(`/courses/${subject.id}`)).units[0].completedCount,0)
        await submit(tests[0])
        await submit(tests[0])
        assert.equal((await get(`/courses/${subject.id}`)).units[1].availability,'locked')
        await submit(tests[1])
        course = await get(`/courses/${subject.id}`)
        assert.equal(course.units[0].availability,'completed')
        assert.equal(course.units[1].availability,'available')
        await get(`/units/${next.id}`)
        await get(`/units/${first.id}`)
        console.log(`PASS ${engine} ${width}px ${subject.slug}`)
      }
      assert.deepEqual(errors,[])
      await session.close()
    }
  } finally {
    await browser.close()
  }
}
