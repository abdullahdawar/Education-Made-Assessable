import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const { request } = createRequire(resolve('output/local/browser-tools/package.json'))('playwright')
const origin = process.env.EMA_BROWSER_URL || 'http://127.0.0.1:5195'
const manifest = JSON.parse(await readFile('output/local/grade1-omnivoice/ps-import.json', 'utf8'))
const partial = process.argv.includes('--partial')
if (!partial) assert.equal(manifest.length, 79)
const digest = value => createHash('sha256').update(value).digest('hex')
const subjects = { mathematics: 35, science: 23, 'pakistan-studies': 16, islamiyat: 5 }
for (const [subject, expectedTotal] of Object.entries(subjects)) {
  const session = await request.newContext({baseURL: origin})
  const fresh = await request.newContext({baseURL: origin})
  const api = async (path, data) => {
    const send = () => data === undefined ? session.get('/api/v2' + path)
      : session.post('/api/v2' + path, {data, headers: {Origin: origin}})
    let response = await send()
    if (response.status() === 429) {
      const retrySeconds = Number(response.headers()['retry-after'])
      assert.ok(retrySeconds > 0 && retrySeconds <= 60, 'Unexpected assessment retry window')
      await sleep((retrySeconds + 1) * 1000)
      response = await send()
    }
    assert.ok(response.ok(), `${path} returned ${response.status()}`)
    return response.json()
  }
  try {
    const {subjects: courses} = await api('/grades/1/subjects')
    const {units} = await api(`/courses/${courses.find(course => course.slug === subject).id}`)
    const targetCount = partial ? manifest.filter(track => track.Subject === subject).length : expectedTotal
    let checked = 0
    for (const unit of units) {
      const content = await api(`/units/${unit.id}`)
      const source = new Map(content.lessons.flatMap((lesson, index) => {
        const id = lesson.id || `lesson-${index + 1}`
        return lesson.sections?.length
          ? lesson.sections.map(part => [`${id}/${part.id}`, part.body.ps])
          : [[id, lesson.body.ps]]
      }))
      const expected = manifest.filter(track => track.Subject === subject && track.Unit === unit.slug)
      const actual = (await api(`/units/${unit.id}/narration`)).filter(track => track.language === 'ps'
        && (!partial || expected.some(item => item.Section === track.section)))
      assert.deepEqual(actual.map(track => track.section).sort(), expected.map(track => track.Section).sort())
      for (const track of actual) {
        const row = expected.find(item => item.Section === track.section)
        assert.equal(digest(source.get(track.section)), row.SourceHash)
        assert.equal(track.narrator, 'omnivoice-pbu')
        const response = await session.get(track.url)
        assert.equal(response.status(), 200)
        assert.equal(digest(await response.body()), row.AudioHash)
        if (units[0].id !== unit.id) assert.equal((await fresh.get(track.url)).status(), 403)
        checked++
      }
      if (unit.id === units.at(-1).id || (partial && checked === targetCount)) break
      const assessments = await api(`/units/${unit.id}/assessments`)
      for (const item of assessments.slice(0, 2)) {
        const attempt = await api(`/assessments/${item.id}/attempts`, {})
        const q = attempt.questions[0]
        const answer = q.type === 'multiple_choice' ? q.options[0].id : q.type === 'true_false' ? 'true' : '1'
        await api(`/attempts/${attempt.id}/submit`, {responses: {[q.id]: answer}})
      }
    }
    assert.equal(checked, targetCount)
    console.log(`PASS ${subject} ${checked} source hashes, protected downloads and audio hashes`)
  } finally {
    await session.dispose()
    await fresh.dispose()
  }
}
