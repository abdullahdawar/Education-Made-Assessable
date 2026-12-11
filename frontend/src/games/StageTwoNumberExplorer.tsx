import { useState } from 'react'
import { pick } from '../platform/api'
import type { Language } from '../platform/api'
import './stage-two-number-explorer.css'

const rounds = [
  { mode: 'recognise', answer: 8 },
  { mode: 'estimate', answer: 43 },
  { mode: 'pairs', answer: 13 },
  { mode: 'pattern', terms: [58, 59, 60], answer: 61 },
  { mode: 'pattern', terms: [42, 40, 38], answer: 36 },
  { mode: 'pattern', terms: [36, 41, 46], answer: 51 },
  { mode: 'pattern', terms: [95, 85, 75], answer: 65 },
] as const
const dotGroups = [3, 2, 3]
const estimateGroups = [8, 7, 9, 5, 8, 6]

export default function StageTwoNumberExplorer({language}: {language: Language}) {
  const tr = (en: string, ps: string) => pick(language, en, ps)
  const [index, setIndex] = useState(0)
  const [value, setValue] = useState('')
  const [pairs, setPairs] = useState(0)
  const [parity, setParity] = useState<'even' | 'odd' | null>(null)
  const [feedback, setFeedback] = useState<'correct' | 'retry' | 'hint' | null>(null)
  const round = rounds[index]
  const correct = feedback === 'correct'
  function reset(next: number) {
    setIndex(next)
    setValue('')
    setPairs(0)
    setParity(null)
    setFeedback(null)
  }
  function check() {
    const answer = Number(value.replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0) & 15)))
    const good = round.mode === 'pairs' ? pairs === 6 && parity === 'odd'
      : round.mode === 'estimate' ? Math.abs(answer - round.answer) <= 5
        : answer === round.answer
    setFeedback(good ? 'correct' : 'retry')
  }

  return <article className="platform-panel stage-two-number-explorer">
    <h3>{tr('Number Explorer', 'شمېرې راوسپړئ')}</h3>
    {index === rounds.length ? <>
      <p role="status">{tr('You finished all seven rounds.', 'تاسو اووه واړه پړاوونه پوره کړل.')}</p>
      <button type="button" onClick={() => reset(0)}>{tr('Play again', 'بیا لوبه وکړئ')}</button>
    </> : <>
      <progress aria-label={tr('Round progress', 'د پړاوونو شمېر')} max={rounds.length} value={index + 1} />
      <p>{index + 1} / {rounds.length}</p>
      <p>{round.mode === 'recognise' ? tr('See the small groups first. How many dots are there altogether?', 'لومړی وړې ډلې وګورئ. ټول څو ټکي دي؟')
        : round.mode === 'estimate' ? tr('Estimate before counting. An estimate within five is close enough.', 'له شمېرلو مخکې اټکل وکړئ. تر پنځو پورې توپیر منل کېږي.')
          : round.mode === 'pairs' ? tr('Pair the counters, then decide if the starting number is even or odd.', 'دانې جوړې کړئ. بیا ووایئ چې د پیل شمېر جفت دی که طاق.')
            : tr('Read the numbers in order. Find the step, then extend the pattern.', 'شمېرې په وار ولولئ. ګام پیدا کړئ، بیا بڼه وغځوئ.')}</p>
      {(round.mode === 'recognise' || round.mode === 'estimate') &&
        <div className="explorer-clusters" role="img" aria-label={(round.mode === 'recognise' ? dotGroups : estimateGroups)
          .map(n => tr(`group of ${n}`, `د ${n} ډله`)).join(', ')}>
          {(round.mode === 'recognise' ? dotGroups : estimateGroups).map((n, group) =>
            <div className={correct ? 'explorer-cluster checked' : 'explorer-cluster'} key={group} aria-hidden="true">
              {Array.from({length: n}, (_, i) => <span key={i} />)}
              {correct && <small>{n}</small>}
            </div>)}
        </div>}
      {round.mode === 'pairs' && <>
        <div className="explorer-clusters" aria-label={tr('Counter pairs', 'د دانو جوړې')}>
          {Array.from({length: pairs}, (_, i) => <div className="explorer-cluster checked" key={i}><span /><span /></div>)}
          <div className="explorer-cluster">{Array.from({length: round.answer - 2 * pairs}, (_, i) => <span key={i} />)}</div>
        </div>
        <p>{tr('Unpaired counters', 'بې جوړې دانې')} <bdi>{round.answer - 2 * pairs}</bdi></p>
        <button type="button" disabled={pairs >= 6 || correct} onClick={() => { setPairs(pairs + 1); setFeedback(null) }}>{tr('Make a pair', 'جوړه جوړه کړئ')}</button>
        <button type="button" aria-pressed={parity === 'even'} disabled={correct} onClick={() => { setParity('even'); setFeedback(null) }}>{tr('Even', 'جفت')}</button>
        <button type="button" aria-pressed={parity === 'odd'} disabled={correct} onClick={() => { setParity('odd'); setFeedback(null) }}>{tr('Odd', 'طاق')}</button>
      </>}
      {round.mode === 'pattern' && <ol className="explorer-pattern" dir="ltr">
        {round.terms.map(term => <li key={term}>{term}</li>)}<li>{correct ? round.answer : '?'}</li>
      </ol>}
      {round.mode !== 'pairs' && <label>{tr('Your number', 'ستاسو شمېره')} <input inputMode="numeric" dir="ltr"
        value={value} disabled={correct} maxLength={3}
        onChange={event => { if (/^[0-9۰-۹٠-٩]*$/.test(event.target.value)) setValue(event.target.value); setFeedback(null) }} /></label>}
      <div className="explorer-actions">
        <button type="button" onClick={() => reset(index)}>{tr('Reset round', 'پړاو بیا پیل کړئ')}</button>
        <button type="button" disabled={correct} onClick={() => setFeedback('hint')}>{tr('Hint', 'اشاره')}</button>
        {correct ? <button type="button" onClick={() => reset(index + 1)}>{tr('Continue', 'مخکې لاړ شئ')}</button>
          : <button type="button" disabled={round.mode === 'pairs' ? parity === null : value === ''} onClick={check}>{tr('Check', 'وګورئ')}</button>}
      </div>
      <p role="status">{correct ? round.mode === 'estimate' ? tr('Close estimate. Count the groups to verify the exact total.', 'اټکل نږدې دی. ډلې وشمېرئ چې سم ټول شمېر پیدا کړئ.')
        : tr('Correct.', 'سم دی.') : feedback === 'retry' || feedback === 'hint' ?
        round.mode === 'pairs' ? tr('Make every possible pair. One left over means odd.', 'څومره جوړې چې کېږي جوړې کړئ. که یوه دانه پاتې شي، شمېر طاق دی.')
          : round.mode === 'pattern' ? tr('Compare two neighbours. Use the same step again.', 'دوه پرله پسې شمېرې پرتله کړئ. بیا هماغه ګام واخلئ.')
            : tr('Use one small group to help judge the rest.', 'له یوې وړې ډلې نه د نورو ډلو په اټکل کې مرسته واخلئ.') : ''}</p>
    </>}
  </article>
}
