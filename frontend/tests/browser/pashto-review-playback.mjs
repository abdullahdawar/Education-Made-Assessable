import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const [origin, grade, manifestPath] = process.argv.slice(2)
const tools = process.env.EMA_PLAYWRIGHT_ROOT
const { chromium } = createRequire(resolve(tools, 'package.json'))('playwright')
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
const recorded = manifest.find(row => row.Grade === Number(grade) &&
  row.Subject === 'mathematics' && row.Narrator === 'omnivoice-pbu-review')
assert.ok(recorded?.Experimental)
assert.equal(recorded.Settings.nativeReview, 'pending')

const browser = await chromium.launch({ executablePath: process.env.EMA_CHROME_PATH })
try {
  for (const width of [390, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } })
    async function api(path) {
      const response = await context.request.get(origin + '/api/v2' + path)
      assert.ok(response.ok(), path)
      return response.json()
    }
    const { subjects } = await api('/grades/' + grade + '/subjects')
    const course = subjects.find(row => row.slug === 'mathematics')
    const { units } = await api('/courses/' + course.id)
    const [first, next] = units
    assert.equal(first.slug, recorded.Unit)
    const path = '/units/' + first.id
    const { lessons } = await api(path)
    const source = lessons.find(lesson => lesson.id === recorded.Section).body.ps
    assert.equal(createHash('sha256').update(source).digest('hex'), recorded.SourceHash)
    const tracks = await api(path + '/narration')
    const track = tracks.find(t => t.narrator === recorded.Narrator && t.section === recorded.Section)
    assert.ok(track?.experimental)
    const locked = await context.request.get(origin + '/api/v2/units/' + next.id + '/narration')
    assert.equal(locked.status(), 403)
    const media = await context.request.get(origin + track.url)
    assert.equal(media.headers()['cache-control'], 'private, no-store')
    assert.equal(createHash('sha256').update(await media.body()).digest('hex'), recorded.AudioHash)
    const page = await context.newPage()
    await page.goto(origin + path)
    await page.getByRole('button', { name: 'پښتو', exact: true }).click()
    await page.locator('.classroom-narration').getByRole('button', { name: 'برخه واورئ', exact: true }).click()
    await page.waitForFunction(() => {
      const audio = document.querySelector('.classroom-narration audio')
      return audio && !audio.paused && audio.currentTime > 0
    })
    console.log(`PASS Grade ${grade} Pashto source, media hash, review playback and lock at ${width}px`)
    await context.close()
  }
} finally {
  await browser.close()
}
