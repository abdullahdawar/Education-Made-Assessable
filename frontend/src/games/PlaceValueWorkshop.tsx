import { useState } from 'react'
import { pick } from '../platform/api'
import type { Language } from '../platform/api'
import './place-value-workshop.css'

const rounds = [
  { target: 24, start: [0, 0], task: 'Build two tens and four ones.', ps: 'دوه لسګونه او څلور یوګونه جوړ کړئ.' },
  { target: 50, start: [2, 0], task: 'Make fifty. Leave the ones space empty.', ps: 'پنځوس جوړ کړئ. د یوګونو ځای تش پرېږدئ.' },
  { target: 37, start: [2, 7], task: 'Keep the ones. Add one more ten.', ps: 'یوګونه همداسې پرېږدئ. یو لسګون ورزیات کړئ.' },
  { target: 61, start: [5, 11], task: 'Trade ten ones for one ten without changing the total.', ps: 'لس یوګونه په یوه لسګون بدل کړئ. ټول شمېر هماغسې وساتئ.' },
  { target: 82, start: [8, 2], task: 'Swap the digits to make twenty-eight.', ps: 'عددونه سره بدل کړئ چې اته ویشت جوړ شي.', solution: 28 },
  { target: 75, start: [6, 15], task: 'Pack as many complete bundles as you can.', ps: 'څومره چې کېدای شي، د لسو پوره ډلې جوړې کړئ.' },
  { target: 94, start: [0, 0], task: 'Build the number that has nine tens and four ones.', ps: 'هغه شمېر جوړ کړئ چې نهه لسګونه او څلور یوګونه لري.' },
] as const

export default function PlaceValueWorkshop({ language }: { language: Language }) {
  const tr = (en: string, ps: string) => pick(language, en, ps)
  const [index, setIndex] = useState(0)
  const [tens, setTens] = useState<number>(rounds[0].start[0])
  const [ones, setOnes] = useState<number>(rounds[0].start[1])
  const [message, setMessage] = useState<'hint' | 'retry' | 'correct' | null>(null)
  const round = rounds[index]
  const finished = index === rounds.length
  const correct = message === 'correct'
  const target = round && ('solution' in round ? round.solution : round.target)
  function load(next: number) {
    setIndex(next)
    setTens(rounds[next]?.start[0] ?? 0)
    setOnes(rounds[next]?.start[1] ?? 0)
    setMessage(null)
  }

  return <article className="platform-panel place-value-workshop">
    <h3>{tr('Place Value Workshop', 'د لسګونو کارځای')}</h3>
    {finished ? <>
      <p role="status">{tr('You finished all seven rounds.', 'تاسو اووه واړه پړاوونه پوره کړل.')}</p>
      <button type="button" onClick={() => load(0)}>{tr('Play again', 'بیا لوبه وکړئ')}</button>
    </> : <>
      <progress aria-label={tr('Round progress', 'د پړاوونو شمېر')} value={index + 1} max={rounds.length} />
      <p>{index + 1} / {rounds.length}</p>
      <p>{tr(round.task, round.ps)}</p>
      <div className="place-value-board">
        {[{ label: tr('Tens', 'لسګونه'), count: tens, max: 9, set: setTens, kind: 'ten' },
          { label: tr('Ones', 'یوګونه'), count: ones, max: 19, set: setOnes, kind: 'one' }].map(column =>
          <fieldset key={column.kind} disabled={correct}>
            <legend>{column.label} <bdi>{column.count}</bdi></legend>
            <div className="place-value-blocks" aria-hidden="true">
              {Array.from({length: column.count}, (_, n) => <span key={n} className={column.kind} />)}
            </div>
            <button type="button" aria-label={tr('Remove ', 'کم کړئ ') + column.label} disabled={column.count === 0}
              onClick={() => { column.set(column.count - 1); setMessage(null) }}>−</button>
            <button type="button" aria-label={tr('Add ', 'زیات کړئ ') + column.label} disabled={column.count === column.max}
              onClick={() => { column.set(column.count + 1); setMessage(null) }}>+</button>
          </fieldset>)}
      </div>
      <p>{tr('Total', 'ټول شمېر')} <bdi>{10 * tens + ones}</bdi></p>
      <div className="place-value-actions">
        <button type="button" disabled={correct || ones < 10 || tens >= 9} onClick={() => {
          setOnes(ones - 10); setTens(tens + 1); setMessage(null)
        }}>{tr('Trade ten ones', 'لس یوګونه بدل کړئ')}</button>
        <button type="button" onClick={() => load(index)}>{tr('Reset round', 'پړاو بیا پیل کړئ')}</button>
        <button type="button" disabled={correct} onClick={() => setMessage('hint')}>{tr('Hint', 'اشاره')}</button>
        {correct
          ? <button type="button" onClick={() => load(index + 1)}>{tr('Continue', 'مخکې لاړ شئ')}</button>
          : <button type="button" onClick={() => setMessage(10 * tens + ones === target && ones < 10 ? 'correct' : 'retry')}>
            {tr('Check my build', 'زما شمېر وګورئ')}</button>}
      </div>
      <p role="status">{message === 'correct' ? tr('Correct. Each bundle is worth ten.', 'سم دی. هره ډله لس دانې لري.')
        : message === 'retry' ? tr('Check both groups. Trade if there are ten or more loose ones.', 'دواړه ډلې وګورئ. که لس یا ډېر یوګونه وي، بدل یې کړئ.')
          : message === 'hint' ? tr('Count bundles by ten. Count loose pieces one at a time.', 'ډلې لس لس وشمېرئ. جلا دانې یو یو وشمېرئ.') : ''}</p>
    </>}
  </article>
}
