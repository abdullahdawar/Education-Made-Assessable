import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { readFile } from 'node:fs/promises'

const origin = 'http://127.0.0.1:5626'
const inventory = JSON.parse(await readFile(process.argv[2], 'utf8'))
const { chromium } = createRequire(resolve(process.env.EMA_PLAYWRIGHT_ROOT, 'package.json'))('playwright')
const browser = await chromium.launch({ executablePath: process.env.EMA_CHROME_PATH })

try {
  const lookup = await browser.newContext()
  const samples = new Map()
  let rangeChecks = 0
  for (const grade of [1, 2, 3, 4, 5, 6]) {
    const { subjects } = await lookup.request.get(origin + '/api/v2/grades/' + grade + '/subjects').then(r => r.json())
    for (const subject of subjects) {
      const { units } = await lookup.request.get(origin + '/api/v2/courses/' + subject.id).then(r => r.json())
      const [first, next] = units
      const url = origin + '/api/v2/units/' + first.id + '/narration'
      if (next) assert.equal((await lookup.request.get(origin + '/api/v2/units/' + next.id + '/narration')).status(), 403)
      const response = await lookup.request.get(url)
      assert.ok(response.ok())
      for (const track of await response.json()) {
        const row = inventory.tracks.find(r => r.grade === grade && r.subject === subject.slug && r.unit === first.slug &&
          r.lesson === track.section && r.narrator === track.narrator)
        assert.ok(row)
        assert.equal(row.language, track.language)
        const audio = await lookup.request.get(origin + track.url, { headers: { Range: 'bytes=0-0' } })
        assert.equal(audio.status(), 206)
        assert.equal(audio.headers()['content-type'], 'audio/mpeg')
        assert.equal(audio.headers()['cache-control'], 'private, no-store')
        assert.equal((await audio.body()).length, 1)
        rangeChecks++
        const key = grade + '/' + row.voice
        if (!samples.has(key)) samples.set(key, { id: first.id, track })
      }
    }
  }
  assert.deepEqual([...new Set([...samples.keys()].map(k => Number(k.split('/')[0])))].sort(), [1, 2, 3, 4, 5, 6])
  console.log('PASS protected media Range checks for ' + rangeChecks + ' first-unit tracks')
  await lookup.close()

  for (const width of [390, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } })
    const page = await context.newPage()
    for (const [key, { id, track }] of samples) {
      await page.goto(origin + '/units/' + id)
      const player = page.locator('.classroom-narration')
      await player.getByLabel('Section').waitFor()
      const language = player.locator('label').filter({ hasText: 'Narration language' }).locator('select')
      if (await language.count()) await language.selectOption(track.language)
      await player.getByLabel('Section').selectOption(track.section)
      const voice = player.getByLabel('Narrator')
      await voice.selectOption(track.narrator)
      const media = page.waitForResponse(r => r.url() === origin + track.url)
      await player.getByRole('button', { name: 'Play section', exact: true }).click()
      assert.ok((await media).ok())
      const audio = player.locator('audio')
      await page.waitForFunction(() => {
        const a = document.querySelector('.classroom-narration audio')
        return a && !a.paused && a.currentTime > 0 && Number.isFinite(a.duration)
      })
      await audio.evaluate(a => a.pause())
      assert.ok(await audio.evaluate(a => a.paused))
      await audio.evaluate(a => {
        a.currentTime = a.duration / 2
      })
      assert.ok(await audio.evaluate(a => a.currentTime > 0))
      await audio.evaluate(async a => {
        a.currentTime = Math.max(0, a.duration - 0.15)
        await a.play()
      })
      await page.waitForFunction(() => document.querySelector('.classroom-narration audio')?.ended === true)
      if (width === 1440) {
        await page.reload()
        await player.getByLabel('Section').waitFor()
      }
      console.log('PASS ' + key + ' actual playback, pause, seek and completion at ' + width + 'px')
    }
    await context.close()
  }
} finally {
  await browser.close()
}
