const root = 'reports/classroom-library-verification/'
const key = 'ema.narration.classroomLibrary.v1'
const legacyKey = 'ema.grade1.omnivoice.nativeReview.v1'
const byId = id => document.getElementById(id)
function node(tag, text) {
  const element = document.createElement(tag)
  if (text !== undefined) element.textContent = text
  return element
}
function readStorage(name) {
  try { return JSON.parse(localStorage.getItem(name) || '{}') }
  catch { return {} }
}
const decisions = ['Pending listening', 'Flagged for review', 'Repair planned', 'Repair validated']
const local = readStorage(key)
const legacy = readStorage(legacyKey)
function format(row, legacyClips) {
  const item = node('details')
  const identifier = [row.subject, row.unit, row.topic, row.lang, row.narrator].join('/')
  const saved = local[identifier]
  const legacyClip = row.lang === 'ps' && legacyClips.find(clip =>
    clip.subject === row.subject && clip.unit === row.unit && clip.section === row.topic)
  const prior = legacyClip && legacy[legacyClip.audio]
  const summary = node('summary', `${row.subject} / ${row.unit} / ${row.topic} · ${row.narrator}${row.lang === 'ur' ? ' (experimental)' : ''}${row.defects.length ? ' · flagged' : ''}`)
  const text = node('p', row.source || 'Source unavailable')
  text.lang = row.lang
  text.dir = row.lang === 'en' ? 'ltr' : 'rtl'
  text.style.whiteSpace = 'pre-wrap'
  const formatStatus = row.duration === null ? 'Decode unavailable' : `Decoded · ${row.duration.toFixed(2)} s · ${row.bytes.toLocaleString()} bytes`
  const facts = node('p', formatStatus + ` · Source ${row.sourceMatch ? 'matches' : 'needs verification'} · Database ${row.registrationMatch ? 'matches' : 'needs verification'}`)
  const issues = node('p', row.defects.length ? row.defects.join(', ') : 'No automated screen flags')
  const native = node('p', `Native review: ${prior?.decision || row.native}${prior?.notes ? ' · ' + prior.notes : ''}`)
  const config = node('details')
  config.append(node('summary','Model and settings'), node('pre',JSON.stringify({
    model:row.model,configurationHash:row.config,settings:row.settings,
    leadingSilence:row.leadingSilence,trailingSilence:row.trailingSilence,maxInternalGap:row.maxInternalGap,
  },null,2)))
  const form = node('form')
  const label = node('label','Repair status ')
  const select = node('select')
  for (const decision of decisions) select.append(new Option(decision))
  select.value = saved?.decision || (row.defects.length ? decisions[1] : decisions[0])
  label.append(select)
  const noteLabel = node('label',' Recording issue or repair note ')
  const note = node('textarea')
  note.value = saved?.note || ''
  noteLabel.append(note)
  const status = node('p')
  status.setAttribute('role','status')
  form.append(label,noteLabel,node('button','Save recording decision'),status)
  form.addEventListener('submit',event => {
    event.preventDefault()
    local[identifier] = {decision:select.value,note:note.value.trim(),date:new Date().toISOString()}
    try {
      localStorage.setItem(key,JSON.stringify(local))
      status.textContent = 'Saved locally.'
    } catch {
      status.textContent = 'The browser could not save this decision.'
    }
  })
  item.append(summary,facts,issues,native,text,config,form)
  item.addEventListener('toggle',() => {
    if (item.open && row.url && !item.querySelector('audio')) {
      const audio = node('audio')
      audio.controls = true
      audio.preload = 'none'
      audio.src = root + row.url
      item.insertBefore(audio,text)
    }
  })
  return item
}
try {
  const [data, native] = await Promise.all([
    fetch(root+'inventory.json').then(r => {if (!r.ok) throw new Error('Local inventory unavailable'); return r.json()}),
    fetch('configuration/grade1-omnivoice-review.json').then(r => r.ok ? r.json() : {}).catch(() => ({})),
  ])
  const {summary, recordings, held} = data
  byId('totals').textContent = `${summary.tracks} recordings · ${summary.decoded} decoded · ${summary.sourceMatches} source matches · ${summary.registered} matching database records · ${summary.held} held`
  for (const row of held) byId('held').append(node('li', `${row.unit} / ${row.topic}`))
  const elements = recordings.map(row => format(row, native.clips || []))
  function render() {
    const search = byId('search').value.toLowerCase().trim()
    const language = byId('language').value
    const flags = byId('flags').checked
    const visible = elements.filter((_, i) => {
      const row = recordings[i]
      return (!language || row.lang === language) && (!flags || row.defects.length) &&
        [row.subject,row.unit,row.topic,row.narrator].some(text => text.includes(search))
    })
    byId('recordings').replaceChildren(...visible)
    byId('visible').textContent = `${visible.length} recordings shown`
  }
  for (const id of ['search','language','flags']) byId(id).addEventListener('input',render)
  render()
  byId('export').addEventListener('click',() => {
    const download = node('a')
    download.download = 'classroom-narration-verification.json'
    download.href = URL.createObjectURL(new Blob([JSON.stringify({summary,recordings,held,local,legacy},null,2)],{type:'application/json'}))
    download.click()
    setTimeout(() => URL.revokeObjectURL(download.href),1000)
  })
} catch (error) {
  byId('totals').textContent = error.message
}
