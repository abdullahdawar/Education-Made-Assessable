import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const origin = 'http://127.0.0.1:5636'
const inventory = JSON.parse(await readFile(process.argv[2], 'utf8'))
const { chromium } = createRequire(resolve(process.env.EMA_PLAYWRIGHT_ROOT, 'package.json'))('playwright')
const browser = await chromium.launch({
  executablePath: process.env.EMA_CHROME_PATH,
  args: ['--autoplay-policy=no-user-gesture-required'],
})
const groups = new Map()
for (const row of inventory.tracks) {
  const key = [row.grade, row.subject, row.unit].join('/')
  if (!groups.has(key)) groups.set(key, new Map())
  groups.get(key).set(row.narrator + '/' + row.lesson, row)
}

async function request(context, path, method = 'GET', data) {
  const send = () => context.request.fetch(origin + '/api/v2' + path, {
    method, data, headers: method === 'GET' ? {} : { Origin: origin },
  })
  let result = await send()
  if (result.status() === 429) {
    const seconds = Number(result.headers()['retry-after'])
    assert.ok(seconds > 0 && seconds <= 120, 'Valid Retry-After')
    await result.dispose()
    await delay((seconds + 1) * 1000)
    result = await send()
  }
  return result
}

async function json(context, path, method = 'GET', data, status = 200) {
  const result = await request(context, path, method, data)
  assert.equal(result.status(), status, path)
  const value = await result.json()
  await result.dispose()
  return value
}

async function course(grade, subject) {
  const context = await browser.newContext()
  let checked = 0
  let held = 0
  const later = new Set()
  try {
    const { units } = await json(context, '/courses/' + subject.id)
    const last = units.findLastIndex(u => groups.has([grade, subject.slug, u.slug].join('/')))
    for (const [index, unit] of units.entries()) {
      if (index > last) break
      const path = '/units/' + unit.id
      const expected = groups.get([grade, subject.slug, unit.slug].join('/')) ?? new Map()
      if (grade === 1 && index > 0) {
        await json(context, path + '/narration', 'GET', undefined, 403)
        held += expected.size
        continue
      }
      const tracks = await json(context, path + '/narration')
      const observed = new Set()
      for (const track of tracks) {
        const key = track.narrator + '/' + track.section
        const row = expected.get(key)
        if (!row) continue // A worker can register another track during a frozen snapshot audit.
        assert.equal(track.language, row.language)
        const media = await context.request.get(origin + track.url)
        assert.equal(media.status(), 200)
        assert.equal(media.headers()['content-type'], 'audio/mpeg')
        assert.equal(media.headers()['cache-control'], 'private, no-store')
        assert.equal(createHash('sha256').update(await media.body()).digest('hex'), row.audioHash)
        await media.dispose()
        const partial = await context.request.get(origin + track.url, { headers: { Range: 'bytes=0-0' } })
        assert.equal(partial.status(), 206)
        assert.equal((await partial.body()).length, 1)
        await partial.dispose()
        observed.add(key)
        if (index > 0 && !later.has(track.language)) {
          const page = await context.newPage()
          try {
            await page.goto(origin + '/units/' + unit.id)
            const player = page.locator('.classroom-narration')
            await player.getByLabel('Section').waitFor()
            const language = player.locator('label').filter({ hasText: 'Narration language' }).locator('select')
            if (await language.count()) await language.selectOption(track.language)
            await player.getByLabel('Section').selectOption(track.section)
            await player.getByLabel('Narrator').selectOption(track.narrator)
            await player.getByRole('button', { name: 'Play section', exact: true }).click()
            await page.waitForFunction(() => {
              const audio = document.querySelector('.classroom-narration audio')
              return audio && !audio.paused && audio.currentTime > 0 && Number.isFinite(audio.duration)
            })
            later.add(track.language)
          } finally { await page.close() }
        }
      }
      assert.equal(observed.size, expected.size, path + ' registered audio coverage')
      checked += observed.size
      if (index === last) break
      if (grade === 1) continue
      const next = '/units/' + units[index + 1].id
      await json(context, next + '/narration', 'GET', undefined, 403)
      const forms = await json(context, path + '/assessments')
      assert.ok(forms.length >= 2)
      for (const form of forms.slice(0, 2)) {
        const attempt = await json(context, '/assessments/' + form.id + '/attempts', 'POST', {}, 201)
        assert.ok(attempt.questions.every(q => q.answer === undefined))
        const responses = Object.fromEntries(attempt.questions.map(q => [q.id,
          q.options?.[0]?.id ?? (q.type === 'true_false' ? 'true' : q.type === 'long_answer' ? 'Here is an example.' : '0')]))
        await json(context, '/attempts/' + attempt.id + '/submit', 'POST', { responses })
      }
    }
    console.log(JSON.stringify({ grade, subject: subject.slug, checked, held, laterPlayback: [...later] }))
    return { checked, held }
  } finally { await context.close() }
}

try {
  const context = await browser.newContext()
  const jobs = []
  for (const grade of [1, 2, 3, 4, 5, 6]) {
    const { subjects } = await json(context, '/grades/' + grade + '/subjects')
    for (const subject of subjects) {
      if (inventory.tracks.some(row => row.grade === grade && row.subject === subject.slug)) jobs.push([grade, subject])
    }
  }
  await context.close()
  // Separate learner contexts allow the normal per-learner request limit to work.
  const results = await Promise.allSettled(jobs.map(([grade, subject]) => course(grade, subject)))
  let checked = 0
  let held = 0
  results.forEach((result, i) => {
    if (result.status === 'fulfilled') {
      checked += result.value.checked
      held += result.value.held
    } else {
      console.error(jobs[i][0], jobs[i][1].slug, result.reason)
      process.exitCode = 1
    }
  })
  console.log(JSON.stringify({ checked, held, snapshot: inventory.tracks.length }))
  assert.equal(checked + held, inventory.tracks.length)
} finally { await browser.close() }
