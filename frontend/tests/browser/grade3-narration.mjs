import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const grade = Number(process.env.EMA_BROWSER_GRADE || 3)
assert.ok([3, 4, 5, 6].includes(grade))
const subject = process.argv[2] || 'mathematics'
assert.ok(['mathematics', 'english', 'science', 'pakistan-studies', 'computer-science'].includes(subject))
const tools = process.env.EMA_PLAYWRIGHT_ROOT
const { chromium } = createRequire(resolve(tools, 'package.json'))('playwright')
const origin = process.env.EMA_BROWSER_URL || 'http://127.0.0.1:5197'
const browser = await chromium.launch({ executablePath: process.env.EMA_CHROME_PATH })
try {
  for (const width of [390, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } })
    const course = await context.request.get(origin + '/api/v2/grades/' + grade + '/subjects').then(r => r.json())
    const selected = course.subjects.find(row => row.slug === subject)
    const { units } = await context.request.get(origin + '/api/v2/courses/' + selected.id).then(r => r.json())
    const [first, next] = units
    const firstUnit = await context.request.get(origin + '/api/v2/units/' + first.id).then(r => r.json())
    const firstSection = firstUnit.lessons[0].id
    const tracks = await context.request.get(origin + '/api/v2/units/' + first.id + '/narration').then(r => r.json())
    assert.ok(tracks.length >= 2)
    if (next) {
      const locked = await context.request.get(origin + '/api/v2/units/' + next.id + '/narration')
      assert.equal(locked.status(), 403)
    }
    const page = await context.newPage()
    await page.goto(origin + '/units/' + first.id)
    const player = page.locator('.classroom-narration')
    for (const narrator of ['bella', 'adam']) {
      await player.getByLabel('Narrator').selectOption(narrator)
      const track = tracks.find(track => track.narrator === narrator && track.section === firstSection)
      assert.ok(track?.experimental)
      const responsePromise = page.waitForResponse(response => response.url() === origin + track.url)
      await player.getByRole('button', { name: 'Play section', exact: true }).click()
      const response = await responsePromise
      assert.ok(response.ok())
      assert.equal(response.headers()['cache-control'], 'private, no-store')
      await page.waitForFunction(() => {
        const audio = document.querySelector('.classroom-narration audio')
        return audio && !audio.paused && audio.currentTime > 0
      })
    }
    await context.close()
    console.log(`PASS Bella and Adam actual playback${next ? ' and locked narration' : ''} for ${subject} at ${width}px`)
  }
} finally {
  await browser.close()
}
