const stamp = document.querySelector('#status')
const readable = seconds => seconds == null ? 'Unavailable' : `${Math.floor(seconds / 3600)} h ${Math.floor(seconds % 3600 / 60)} m ${Math.floor(seconds % 60)} s`
const format = value => value == null ? 'Database unavailable' : value
function renderList(selector, values) {
  document.querySelector(selector).replaceChildren(...values.map(([label, value]) => {
    const row = document.createElement('p')
    const title = document.createElement('strong')
    title.textContent = label
    row.append(title, ' · ', String(value))
    return row
  }))
}
async function refresh() {
  try {
    const response = await fetch('configuration/grade1-generation-progress.json', {cache: 'no-store'})
    if (!response.ok) throw new Error('Local progress data unavailable')
    const data = await response.json()
    const subjects = Object.entries(data.subjects)
    const eligible = subjects.reduce((total, [, subject]) => total + subject.eligible, 0)
    const queued = subjects.reduce((total, [, subject]) => total + subject.queued, 0)
    const stateTotals = Object.values(data.inventory ?? {}).reduce((result, row) => {
      for (const [state, count] of Object.entries(row)) result[state] = (result[state] ?? 0) + (count ?? 0)
      return result
    }, {})
    const updated = new Date(data.updated)
    const stale = Date.now() - updated.getTime() > 45000
    stamp.textContent = `${stale ? 'Monitor offline. Last snapshot' : 'Last checked'} ${updated.toLocaleString()}`
    renderList('#overview', [
      ['Eligible', eligible], ['Vocabulary reviewed', `${data.vocabularyReviewed ?? queued} / ${eligible}`],
      ['Admitted jobs including finished work', queued],
      ['Waiting in active queue', stateTotals.queued ?? 0],
      ['Prepared for import and queue admission', stateTotals.awaiting_import ?? 0],
      ['Qualified-review holds', stateTotals.held ?? 0],
      ['Generating', stale ? 'Unknown' : data.active.join(', ') || 'Idle'],
      ['Completed', data.completed], ['Technically validated', data.validated],
      ['Imported', format(data.imported)], ['Available in classroom with normal unit access', format(data.available)],
      ['Failures awaiting retry', data.failed.join(', ') || 'None'], ['Pending native listening', data.validated],
      ['Average CPU wall time per second of audio', data.realTimeFactor == null ? 'Unavailable' : `${data.realTimeFactor.toFixed(1)} s`],
      ['Estimated compute for outstanding queued topics', readable(data.queuedEtaSeconds)],
      ['Estimated compute for all eligible jobs outside review holds', readable(data.fullEtaSeconds)],
      ['Audio duration', readable(data.duration)], ['Validated MP3 storage', `${(data.bytes / 1048576).toFixed(2)} MiB`],
      ['Last completed recording', data.checkpoint ? new Date(data.checkpoint).toLocaleString() : 'None'],
    ])
    renderList('#subjects', subjects.map(([name, s]) => {
      const states = data.inventory?.[name]
      const playback = states?.playable == null ? 'playback unavailable' : `${states.playable} playable`
      const details = states ? ` · ${states.queued ?? 0} waiting · ${states.running ?? 0} running · ${states.held ?? 0} held` : ''
      return [name.replaceAll('-', ' '), `${s.eligible} eligible · ${s.validated} validated · ${playback}${details}`]
    }))
  } catch (error) {
    stamp.textContent = error.message
  }
}
await refresh()
setInterval(refresh, 15000)
