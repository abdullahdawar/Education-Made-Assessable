function node(tag, copy) {
  const el=document.createElement(tag)
  if (copy !== undefined) el.textContent=copy
  return el
}

function textPanel(caption, copy) {
  const panel=node('section')
  const text=node('p',copy)
  text.className='copy'
  text.dir='rtl'
  text.lang='ps'
  panel.append(node('h3',caption),text)
  return panel
}

const storageKey = 'ema.grade1.omnivoice.nativeReview.v1'
const decisions = ['Pending', 'Approved by reviewer', 'Pronunciation issue', 'Vocabulary issue', 'Other issue']
const criteria = {
  pronunciation: 'Pronunciation — words, numbers and subject terms are pronounced correctly.',
  intelligibility: 'Intelligibility — a Grade 1 child can follow the pace, pauses and articulation.',
  accent: 'Peshawari accent — rhythm, stress and vowel sounds are natural for Pakistani Peshawari Pashto.',
  vocabulary: 'Vocabulary simplicity — wording is familiar and difficult terms are explained clearly.',
  accuracy: 'Narration accuracy — audio preserves the written meaning without omissions, repeats or added words.',
}

function savedReviews() {
  try { return JSON.parse(localStorage.getItem(storageKey) || '{}') }
  catch { return {} }
}

function reviewForm(row) {
  const form = node('form')
  const key = row.audio
  const saved = savedReviews()[key]
  const status = node('label', 'Native-listening decision ')
  const picker = node('select')
  for (const choice of decisions) picker.append(new Option(choice, choice))
  picker.value = saved?.decision || decisions[0]
  status.append(picker)
  const label = node('label', 'Reviewer and notes, including timestamp when useful ')
  const notes = node('textarea')
  notes.value = saved?.notes || ''
  label.append(notes)
  const checklist = node('fieldset')
  checklist.append(node('legend', 'Listening checklist'))
  const checks = Object.entries(criteria).map(([id, copy]) => {
    const item = node('label', ' ' + copy)
    const checkbox = node('input')
    checkbox.type = 'checkbox'
    checkbox.checked = saved?.checks?.[id] === true
    item.prepend(checkbox)
    checklist.append(item, node('br'))
    return [id, checkbox]
  })
  const save = node('button', 'Save review')
  const result = node('p', saved ? `Saved locally · ${saved.decision}` : 'Pending native listening')
  result.setAttribute('role', 'status')
  form.append(checklist, status, node('br'), label, node('br'), save, result)
  form.addEventListener('submit', event => {
    event.preventDefault()
    const checklistDecisions = Object.fromEntries(checks.map(([id, input]) => [id, input.checked]))
    if (picker.value === 'Approved by reviewer' && !Object.values(checklistDecisions).every(Boolean)) {
      result.textContent = 'Confirm all five listening checks before approving.'
      return
    }
    const reviews = savedReviews()
    reviews[key] = {subject: row.subject, unit: row.unit, topic: row.section,
      decision: picker.value, checks: checklistDecisions, notes: notes.value.trim(), updated: new Date().toISOString()}
    try {
      localStorage.setItem(storageKey, JSON.stringify(reviews))
      result.textContent = `Saved locally · ${picker.value}`
    } catch {
      result.textContent = 'The browser could not save this review.'
    }
  })
  return form
}

document.getElementById('export').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(savedReviews(), null, 2)], {type: 'application/json'}))
  const link = node('a')
  link.href = url
  link.download = 'grade1-omnivoice-native-listening.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
})

try {
  const response=await fetch('configuration/grade1-omnivoice-review.json',{cache:'no-store'})
  if (!response.ok) throw new Error('The classroom QA manifest is unavailable')
  const data=await response.json()
  const inventory=document.getElementById('inventory')
  for (const [subject,n] of Object.entries(data.subjects)) {
    inventory.append(node('p',`${subject.replaceAll('-',' ')} · ${n.validated}/${n.eligible} technically validated · ${n.queued} queued`))
  }
  const clips=document.getElementById('clips')
  const groups = new Map()
  for (const row of data.clips.toSorted((a, b) =>
    a.subject.localeCompare(b.subject) || a.unit.localeCompare(b.unit, undefined, {numeric: true})
    || a.section.localeCompare(b.section, undefined, {numeric: true}))) {
    if (!groups.has(row.subject)) {
      const group = node('section')
      group.append(node('h2', row.subject.replaceAll('-', ' ')))
      groups.set(row.subject, group)
      clips.append(group)
    }
    const card=node('article')
    const columns=node('div')
    columns.className='columns'
    columns.append(textPanel('Previous writing',row.previous),textPanel('Narrated topic source',row.source))
    const audio=node('audio')
    audio.controls=true
    audio.preload='none'
    audio.src=row.audio
    audio.setAttribute('aria-label',`${row.unit} ${row.section}`)
    const setting=row.settings
    card.append(node('h3',`${row.unit} · ${row.section}`),columns,
      node('p',`${row.status} · ${row.seconds.toFixed(2)} s audio · ${row.generationSeconds} s CPU wall · ${row.bytes} bytes`),
      node('p',`${setting.languageCode} · ${setting.quantization} · seed ${setting.seed} · ${setting.steps} steps`),audio,reviewForm(row))
    groups.get(row.subject).append(card)
  }
} catch (error) {
  document.getElementById('status').textContent=error.message
}
