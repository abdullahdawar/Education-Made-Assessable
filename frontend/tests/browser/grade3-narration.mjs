import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const tools = process.env.EMA_PLAYWRIGHT_ROOT
const { chromium } = createRequire(resolve(tools, 'package.json'))('playwright')
const origin = process.env.EMA_BROWSER_URL || 'http://127.0.0.1:5197'
const browser = await chromium.launch({ executablePath: process.env.EMA_CHROME_PATH })
try {
  for (const width of [390, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } })
    const course = await context.request.get(origin + '/api/v2/grades/3/subjects').then(r => r.json())
    const math = course.subjects.find(subject => subject.slug === 'mathematics')
    const { units } = await context.request.get(origin + '/api/v2/courses/' + math.id).then(r => r.json())
    const [first, next] = units
    const tracks = await context.request.get(origin + '/api/v2/units/' + first.id + '/narration').then(r => r.json())
    assert.ok(tracks.length >= 2)
    const locked = await context.request.get(origin + '/api/v2/units/' + next.id + '/narration')
    assert.equal(locked.status(), 403)
    const page = await context.newPage()
    await page.goto(origin + '/units/' + first.id)
    const player = page.locator('.classroom-narration')
    for (const narrator of ['bella', 'adam']) {
      await player.getByLabel('Narrator').selectOption(narrator)
      const track = tracks.find(track => track.narrator === narrator && track.section === 'read-and-build')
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
    console.log(`PASS Bella and Adam actual playback and locked narration at ${width}px`)
  }
} finally {
  await browser.close()
}
