import {useState} from 'react'
import {pick} from '../platform/api'
import type {Language} from '../platform/api'
import './rupee-purses.css'

const rounds = [
  {tokens:[5,2], mode:'match', target:7},
  {tokens:[5,5], mode:'match', target:10, limit:3},
  {tokens:[10,2,2], mode:'match', target:14, limit:4},
  {tokens:[10,5,2,1], mode:'more', target:18},
  {tokens:[20,10,2], mode:'less', target:32},
  {tokens:[20,10,10], mode:'match', target:40, limit:3},
  {tokens:[50,10,5,2,1], mode:'match', target:68, limit:6},
] as const
const values=[1,2,5,10,20,50]

export default function RupeePurses({language}: {language: Language}) {
  const tr=(en:string,ps:string)=>pick(language,en,ps)
  const [index,setIndex]=useState(0)
  const [purse,setPurse]=useState<number[]>([])
  const [feedback,setFeedback]=useState<'correct'|'retry'|'hint'|null>(null)
  const round=rounds[index]
  const correct=feedback==='correct'
  const total=purse.reduce((a,b)=>a+b,0)
  function reset(next:number) {setIndex(next);setPurse([]);setFeedback(null)}
  return <article className="platform-panel rupee-purses">
    <h3>{tr('Rupee Purses','د روپیو کڅوړې')}</h3>
    {!round ? <>
      <p role="status">{tr('You finished all seven rounds.','تاسو اووه واړه پړاوونه پوره کړل.')}</p>
      <button type="button" onClick={()=>reset(0)}>{tr('Play again','بیا لوبه وکړئ')}</button>
    </> : <>
      <progress aria-label={tr('Round progress','د پړاوونو شمېر')} value={index+1} max={rounds.length}/>
      <p>{index+1} / {rounds.length}</p>
      <p>{round.mode==='match'?tr('Make the same value with a different set of tokens.','په بېلو سکو یا نوټونو هماغومره روپۍ جوړې کړئ.')
        :round.mode==='more'?tr('Make a purse with a greater value.','داسې کڅوړه جوړه کړئ چې ارزښت یې ډېر وي.')
          :tr('Make a purse with a smaller value. Leave at least one token.','داسې کڅوړه جوړه کړئ چې ارزښت یې کم وي. لږ تر لږه یوه سکه یا نوټ پکې پرېږدئ.')}</p>
      {'limit' in round && <p>{tr(`Use no more than ${round.limit} tokens.`,`تر ${round.limit} زیاتې سکې یا نوټونه مه کاروئ.`)}</p>}
      <div className="rupee-display"><strong>{tr('Compare with','له دې سره پرتله کړئ')}</strong>
        {round.tokens.map((n,i)=><span key={i}>Rs {n}</span>)}
      </div>
      <fieldset disabled={correct}>
        <legend>{tr('Add a practice token','تمریني سکه یا نوټ ورزیات کړئ')}</legend>
        {values.map(n=><button type="button" key={n} disabled={purse.length>=12}
          aria-label={tr('Add Rs','روپۍ ورزیاتې کړئ')+' '+n}
          onClick={()=>{setPurse([...purse,n]);setFeedback(null)}}>Rs {n}</button>)}
      </fieldset>
      <div className="rupee-display"><strong>{tr('Your purse','ستاسو کڅوړه')}</strong>
        {purse.map((n,i)=><button type="button" key={i} disabled={correct} aria-label={tr('Remove Rs','روپۍ کمې کړئ')+' '+n}
          onClick={()=>{setPurse(purse.filter((_,j)=>i!==j));setFeedback(null)}}>Rs {n} ×</button>)}
      </div>
      <p>{tr('Your total','ستاسو ټولې روپۍ')} <bdi>Rs {total}</bdi></p>
      <button type="button" onClick={()=>reset(index)}>{tr('Reset round','پړاو بیا پیل کړئ')}</button>
      <button type="button" disabled={correct} onClick={()=>setFeedback('hint')}>{tr('Hint','اشاره')}</button>
      {correct?<button type="button" onClick={()=>reset(index+1)}>{tr('Continue','مخکې لاړ شئ')}</button>
        :<button type="button" disabled={purse.length===0} onClick={()=>{
          const sameSet=[...purse].sort().join(',')===[...round.tokens].sort().join(',')
          const equal=total===round.target&&!sameSet&&(!('limit' in round)||purse.length<=round.limit)
          setFeedback((round.mode==='match'?equal:round.mode==='more'?total>round.target:total<round.target)?'correct':'retry')
        }}>{tr('Compare purses','کڅوړې پرتله کړئ')}</button>}
      <p role="status">{correct?tr('Correct. The values fit the challenge.','سم دی. د روپیو ارزښتونه له پوښتنې سره برابر دي.')
        :feedback==='hint'||feedback==='retry'?tr('Add the values in each purse. For equal value, change the tokens while keeping the total.','د هرې کڅوړې د روپیو ارزښتونه جمع کړئ. د برابر ارزښت لپاره سکې یا نوټونه بدل کړئ، خو ټولې روپۍ هماغومره وساتئ.') : ''}</p>
    </>}
  </article>
}
