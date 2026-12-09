import { useState } from 'react'
import { pick } from '../platform/api'
import type { Language } from '../platform/api'
import './number-trail.css'

const rounds = [
  { cards: [57, 35, 42], answer: [35, 42, 57], mode: 'ascending' },
  { cards: [64, 69, 61], answer: [61, 64, 69], mode: 'ascending' },
  { cards: [32, 83, 38, 82], answer: [83, 82, 38, 32], mode: 'descending' },
  { cards: [46, 54, 50, 48], answer: [50], mode: 'third' },
  { cards: [20, 30], answer: [20], mode: 'round', marker: 23 },
  { cards: [60, 70], answer: [70], mode: 'round', marker: 65 },
  { cards: [90, 100], answer: [100], mode: 'round', marker: 98 },
] as const

export default function NumberTrail({ language }: { language: Language }) {
  const tr = (en: string, ps: string) => pick(language, en, ps)
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<number[]>([])
  const [feedback, setFeedback] = useState<'retry' | 'correct' | 'hint' | null>(null)
  const round = rounds[index]
  const correct = feedback === 'correct'
  const sequence = round?.mode === 'ascending' || round?.mode === 'descending'
  const marker = round && 'marker' in round ? round.marker : undefined
  function reset(next: number) {
    setIndex(next)
    setSelected([])
    setFeedback(null)
  }

  return <article className="platform-panel number-trail">
    <h3>{tr('Number Trail', 'د شمیرو لاره')}</h3>
    {index === rounds.length ? <>
      <p role="status">{tr('You finished all seven rounds.', 'تاسو اووه واړه پړاوونه پوره کړل.')}</p>
      <button type="button" onClick={() => reset(0)}>{tr('Play again', 'بیا لوبه وکړئ')}</button>
    </> : <>
      <progress aria-label={tr('Round progress', 'د پړاوونو شمېر')} max={rounds.length} value={index + 1} />
      <p>{index + 1} / {rounds.length}</p>
      <p>{round.mode === 'ascending' ? tr('Put the cards in order from smallest to largest.', 'کارتونه له وړوکي نه تر غټ پورې په وار کېږدئ.')
        : round.mode === 'descending' ? tr('Put the cards in order from largest to smallest.', 'کارتونه له غټ نه تر وړوکي پورې په وار کېږدئ.')
          : round.mode === 'third' ? tr('The cards are in a line. Pick the third card from the marked start.', 'کارتونه په کتار کې دي. له نښه شوي پیل نه درېیم کارت وټاکئ.')
            : tr('Follow the dot on the number line. Choose the nearest ten. At halfway choose the greater ten.', 'ټکی د شمیرو پر کرښه وګورئ. نږدې لسګون وټاکئ. که په منځ کې وي، غټ لسګون وټاکئ.')}</p>
      {marker !== undefined && <div className="number-trail-axis" dir="ltr"
        aria-label={tr('Number line', 'د شمیرو کرښه') + ` ${round.cards[0]} – ${round.cards[1]}. ${tr('Marker', 'ټکی')} ${marker}`}>
        <span>{round.cards[0]}</span><span>{round.cards[1]}</span>
        <mark style={{insetInlineStart: `${(marker - round.cards[0]) * 10}%`}}>{marker}</mark>
      </div>}
      {round.mode === 'third' && <p>{tr('Start ↓', 'پیل ↓')}</p>}
      <div className={round.mode === 'third' ? 'number-trail-cards ordinal' : 'number-trail-cards'}>
        {round.cards.map(card => <button type="button" key={card} disabled={correct || (sequence && selected.includes(card))}
          aria-pressed={!sequence ? selected.includes(card) : undefined}
          onClick={() => { setSelected(sequence ? [...selected, card] : [card]); setFeedback(null) }}><bdi>{card}</bdi></button>)}
      </div>
      {sequence && <ol className="number-trail-selection" aria-label={tr('Your order', 'ستاسو ترتیب')}>
        {selected.map(card => <li key={card}><bdi>{card}</bdi></li>)}
      </ol>}
      <div className="number-trail-cards">
        <button type="button" onClick={() => reset(index)}>{tr('Reset round', 'پړاو بیا پیل کړئ')}</button>
        <button type="button" disabled={correct} onClick={() => setFeedback('hint')}>{tr('Hint', 'اشاره')}</button>
        {correct ? <button type="button" onClick={() => reset(index + 1)}>{tr('Continue', 'مخکې لاړ شئ')}</button>
          : <button type="button" disabled={selected.length !== round.answer.length}
            onClick={() => setFeedback(round.answer.every((card, slot) => selected[slot] === card) ? 'correct' : 'retry')}>
            {tr('Check the trail', 'لاره وګورئ')}</button>}
      </div>
      <p role="status">{feedback === 'correct' ? tr('Correct. Your trail is ready.', 'سم دی. لاره مو تیاره ده.')
        : feedback === 'retry' ? tr('Try again. Use the hint, then check the order or distance.', 'بیا هڅه وکړئ. اشاره وګورئ، بیا ترتیب یا واټن وګورئ.')
          : feedback === 'hint' ? marker !== undefined ? tr('Count steps from the dot to both ends.', 'له ټکي نه دواړو سرونو ته ګامونه وشمېرئ.')
            : round.mode === 'third' ? tr('Count places from the top. Leave each card in its place.', 'له پاسه ځایونه وشمېرئ. هر کارت په خپل ځای پرېږدئ.')
              : tr('Compare tens first. If they match, compare ones.', 'لومړی لسګونه وګورئ. که برابر وي، یوګونه وګورئ.') : ''}</p>
    </>}
  </article>
}
