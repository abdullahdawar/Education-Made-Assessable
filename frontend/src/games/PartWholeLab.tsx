import { useState } from 'react'
import { pick } from '../platform/api'
import type { Language } from '../platform/api'
import './part-whole-lab.css'

const rounds = [
  { whole: 20, known: 12, mode: 'part' },
  { whole: 40, known: 27, mode: 'part' },
  { whole: 70, known: 42, mode: 'part' },
  { whole: 49, known: 26, mode: 'inverse' },
  { whole: 58, known: 35, mode: 'inverse' },
  { whole: 68, known: 41, mode: 'estimate' },
  { whole: 76, known: 34, mode: 'estimate' },
] as const

export default function PartWholeLab({language}: {language: Language}) {
  const tr = (en: string, ps: string) => pick(language, en, ps)
  const [index, setIndex] = useState(0)
  const [part, setPart] = useState(0)
  const [estimate, setEstimate] = useState<number>()
  const [inverse, setInverse] = useState<'subtract' | 'add'>('add')
  const [feedback, setFeedback] = useState<'retry'|'hint'|'correct'|null>(null)
  const round = rounds[index]
  const correct = feedback === 'correct'
  const estimated = round?.mode === 'estimate'
  const estimatedDifference = round && Math.round(round.whole / 10) * 10 - Math.round(round.known / 10) * 10
  function reset(next: number) {
    setIndex(next); setPart(0); setEstimate(undefined); setInverse('add'); setFeedback(null)
  }
  const labels = { whole: tr('Whole', 'ټول'), known: tr('Known part', 'معلومه برخه'), built: tr('Your part', 'ستاسو برخه') }

  return <article className="platform-panel part-whole-lab">
    <h3>{tr('Part–Whole Lab', 'د برخو او ټول شمېر لوبه')}</h3>
    {index === rounds.length ? <>
      <p role="status">{tr('You finished all seven rounds.', 'تاسو اووه واړه پړاوونه پوره کړل.')}</p>
      <button type="button" onClick={() => reset(0)}>{tr('Play again', 'بیا لوبه وکړئ')}</button>
    </> : <>
      <progress aria-label={tr('Round progress', 'د پړاوونو شمېر')} value={index + 1} max={rounds.length} />
      <p>{index + 1} / {rounds.length}</p>
      <p>{estimated ? tr('Round the whole and known part to the nearest ten to estimate their difference. Then build the exact missing part.', 'ټول او معلومه برخه نږدې لسګون ته یوسئ او توپیر یې اټکل کړئ. بیا سمه ورکه برخه جوړه کړئ.')
        : round.mode === 'inverse' ? tr('Build the missing part. Choose the operation that takes the known part away from the whole.', 'ورکه برخه جوړه کړئ. هغه حساب وټاکئ چې معلومه برخه له ټول شمېر نه کموي.')
          : tr('Fill the gap to make the two parts equal the whole.', 'تشه ډکه کړئ چې دواړه برخې له ټول شمېر سره برابرې شي.')}</p>
      <div className="part-whole-bars">
        <strong>{labels.whole} <bdi>{round.whole}</bdi></strong>
        <div className="part-whole-bar" aria-hidden="true">
          <span className="known-part" style={{width:`${round.known / round.whole * 100}%`}} />
          <span className="built-part" style={{width:`${part / round.whole * 100}%`}} />
        </div>
        <p>{labels.known} <bdi>{round.known}</bdi> · {labels.built} <bdi>{part}</bdi></p>
      </div>
      {estimated && <fieldset disabled={correct}>
        <legend>{tr('Estimated difference', 'اټکلي توپیر')}</legend>
        {[estimatedDifference - 10, estimatedDifference, estimatedDifference + 10].map(value =>
          <button type="button" key={value} aria-pressed={estimate === value} onClick={() => {setEstimate(value); setFeedback(null)}}>{value}</button>)}
      </fieldset>}
      {round.mode === 'inverse' && <fieldset disabled={correct}>
        <legend>{tr('Choose an operation', 'حساب وټاکئ')}</legend>
        <button type="button" aria-pressed={inverse === 'add'} onClick={() => {setInverse('add');setFeedback(null)}}>{tr('Add', 'جمع')}</button>
        <button type="button" aria-pressed={inverse === 'subtract'} onClick={() => {setInverse('subtract');setFeedback(null)}}>{tr('Subtract', 'کمول')}</button>
      </fieldset>}
      <fieldset disabled={correct}>
        <legend>{tr('Build the missing part', 'ورکه برخه جوړه کړئ')}</legend>
        {[-10,-1,1,10].map(move => <button type="button" key={move} disabled={part + move < 0 || part + move > round.whole}
          aria-label={move === -10 ? tr('Remove ten', 'لس کم کړئ') : move === -1 ? tr('Remove one', 'یو کم کړئ')
            : move === 1 ? tr('Add one', 'یو زیات کړئ') : tr('Add ten', 'لس زیات کړئ')}
          onClick={() => {setPart(part+move);setFeedback(null)}}>{move>0 ? '+'+move : move}</button>)}
      </fieldset>
      <button type="button" onClick={() => reset(index)}>{tr('Reset round', 'پړاو بیا پیل کړئ')}</button>
      <button type="button" disabled={correct} onClick={() => setFeedback('hint')}>{tr('Hint', 'اشاره')}</button>
      {correct ? <button type="button" onClick={() => reset(index+1)}>{tr('Continue', 'مخکې لاړ شئ')}</button>
        : <button type="button" onClick={() => setFeedback(part + round.known === round.whole
          && (!estimated || estimate === estimatedDifference)
          && (round.mode !== 'inverse' || inverse === 'subtract') ? 'correct' : 'retry')}>{tr('Check the bar', 'برخې وګورئ')}</button>}
      <p role="status">{correct ? tr('Correct. The two parts make the whole.', 'سم دی. دواړه برخې ټول شمېر جوړوي.')
        : feedback === 'retry' || feedback === 'hint' ? estimated
          ? tr('Check the rounded difference and the exact gap separately.', 'اټکلي توپیر او کره تشه جلا وګورئ.')
          : tr('Subtract the known part from the whole. Check by adding the two parts.', 'معلومه برخه له ټول شمېر نه کمه کړئ. بیا دواړه برخې جمع کړئ.')
          : ''}</p>
    </>}
  </article>
}
