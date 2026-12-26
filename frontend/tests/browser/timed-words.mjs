import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { createServer } from 'vite'

const { chromium } = createRequire(resolve(process.env.EMA_PLAYWRIGHT_ROOT, 'package.json'))('playwright')
const server = await createServer({ server: { host: '127.0.0.1', port: 5677, strictPort: true } })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.EMA_CHROME_PATH })
try {
  const page = await browser.newPage()
  const body = 'Hello, world!'
  const cues = [{ start: 0, end: 5, from: 0, to: 0.4 }, { start: 7, end: 12, from: 0.6, to: 1 }]
  await page.route('**/api/v2/**', async route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/narration/1')) {
      const wav = Buffer.alloc(16044)
      wav.write('RIFF', 0)
      wav.writeUInt32LE(16036, 4)
      wav.write('WAVEfmt ', 8)
      wav.writeUInt32LE(16, 16)
      wav.writeUInt16LE(1, 20)
      wav.writeUInt16LE(1, 22)
      wav.writeUInt32LE(8000, 24)
      wav.writeUInt32LE(16000, 28)
      wav.writeUInt16LE(2, 32)
      wav.writeUInt16LE(16, 34)
      wav.write('data', 36)
      wav.writeUInt32LE(16000, 40)
      const range = route.request().headers().range
      if (!range) return route.fulfill({ body: wav, contentType: 'audio/wav' })
      const start = Number(range.match(/bytes=(\d+)/)[1])
      return route.fulfill({
        status: 206, body: wav.subarray(start), contentType: 'audio/wav',
        headers: { 'Content-Range': `bytes ${start}-16043/16044`, 'Accept-Ranges': 'bytes' },
      })
    }
    const json = path.endsWith('/narration') ? [{
      id: 1, section: 'test', language: 'en', narrator: 'fixture', label: 'Fixture',
      duration: 1, url: '/api/v2/units/1/narration/1', wordTiming: cues,
    }] : path.endsWith('/units/1') ? {
      label: { en: 'Practice' }, narrationLanguages: ['en'],
      lessons: [{ id: 'test', body: { en: body }, label: { en: 'Sample' } }],
    } : []
    await route.fulfill({ json })
  })
  await page.goto('http://127.0.0.1:5677/units/1')
  await page.getByText('Play section', { exact: true }).click({ timeout: 6000 })
  const mark = page.locator('.spoken-word')
  await mark.waitFor()
  const audio = page.locator('audio')
  await page.waitForFunction(() => document.querySelector("audio")?.readyState >= 2)
  await audio.evaluate(a => { a.pause(); a.currentTime = 0.7 })
  await page.waitForTimeout(250)
  assert.equal(await mark.textContent({ timeout: 1500 }), 'world')
  assert.equal(await page.locator('.lesson p').textContent(), body)
  await page.locator('.lesson').screenshot({ path: process.env.EMA_WORD_SCREENSHOT })
  await audio.evaluate(a => { a.currentTime = 0.5 })
  await mark.waitFor({ state: 'detached' })
  await audio.evaluate(a => a.play())
  await page.waitForFunction(() => document.querySelector('audio')?.ended)
  await mark.waitFor({ state: 'detached' })
  console.log('PASS synthetic cue, pause, seek, gap, punctuation and end')
} finally {
  await browser.close()
  await server.close()
}
