import {useState} from 'react'
import {pick} from '../platform/api'
import type {Language} from '../platform/api'
import './array-foundry.css'

const rounds = [
  {mode:'array', groups:2, each:5},
  {mode:'array', groups:4, each:2},
  {mode:'array', groups:1, each:6},
  {mode:'sharing', groups:3, each:4},
  {mode:'sharing', groups:5, each:2},
  {mode:'grouping', groups:4, each:5},
  {mode:'grouping', groups:3, each:10},
] as const
export default function ArrayFoundry({language}: {language: Language}) {
  const tr = (en:string, ps:string) => pick(language,en,ps)
  const [index,setIndex]=useState(0)
  const [groups,setGroups]=useState(1)
  const [each,setEach]=useState(1)
  const [feedback,setFeedback]=useState<'correct'|'retry'|'hint'|null>(null)
  const round=rounds[index]
  const correct=feedback==='correct'
  function reset(next:number) {
    const config=rounds[next]
    setIndex(next)
    setGroups(config?.mode==='sharing'?config.groups:1)
    setEach(config?.mode==='grouping'?config.each:1)
    setFeedback(null)
  }
  return <article className="platform-panel array-foundry">
    <h3>{tr('Array Foundry','د دانو د ډلو لوبه')}</h3>
    {!round ? <>
      <p role="status">{tr('You finished all seven rounds.','تاسو اووه واړه پړاوونه پوره کړل.')}</p>
      <button type="button" onClick={()=>reset(0)}>{tr('Play again','بیا لوبه وکړئ')}</button>
    </> : <>
      <progress aria-label={tr('Round progress','د پړاوونو شمېر')} value={index+1} max={rounds.length}/>
      <p>{index+1} / {rounds.length}</p>
      <p>{round.mode==='array'?tr(`Build ${round.groups} rows of ${round.each}.`,`${round.groups} کتارونه جوړ کړئ. په هر کتار کې ${round.each} دانې کېږدئ.`)
        : round.mode==='sharing'?tr(`Share ${round.groups*round.each} counters equally between ${round.groups} groups.`,`${round.groups*round.each} دانې په ${round.groups} برابرو ډلو ووېشئ.`)
          : tr(`Use all ${round.groups*round.each} counters. Put ${round.each} in every group.`,`ټولې ${round.groups*round.each} دانې وکاروئ. په هره ډله کې ${round.each} دانې کېږدئ.`)}</p>
      <div className="foundry-rows" aria-hidden="true">
        {Array.from({length:groups},(_,i)=><div key={i}>
          {Array.from({length:each},(_,n)=><span key={n}/>)}
        </div>)}
      </div>
      <p>{tr('Rows or groups','کتارونه یا ډلې')} <bdi>{groups}</bdi> · {tr('In each','په هره ډله کې')} <bdi>{each}</bdi> · {tr('Total','ټول')} <bdi>{groups*each}</bdi></p>
      <fieldset disabled={correct}>
        <legend>{tr('Build equal groups','برابرې ډلې جوړې کړئ')}</legend>
        {round.mode!=='sharing' && <>
          <button type="button" disabled={groups===1} onClick={()=>{setGroups(groups-1);setFeedback(null)}}>{tr('Remove a group','یوه ډله کمه کړئ')}</button>
          <button type="button" disabled={groups===10} onClick={()=>{setGroups(groups+1);setFeedback(null)}}>{tr('Add a group','یوه ډله زیاته کړئ')}</button>
        </>}
        {round.mode!=='grouping' && <>
          <button type="button" disabled={each===1} onClick={()=>{setEach(each-1);setFeedback(null)}}>{tr('One fewer in each','په هره ډله کې یوه کمه کړئ')}</button>
          <button type="button" disabled={each===10} onClick={()=>{setEach(each+1);setFeedback(null)}}>{tr('One more in each','په هره ډله کې یوه زیاته کړئ')}</button>
        </>}
      </fieldset>
      <button type="button" onClick={()=>reset(index)}>{tr('Reset round','پړاو بیا پیل کړئ')}</button>
      <button type="button" disabled={correct} onClick={()=>setFeedback('hint')}>{tr('Hint','اشاره')}</button>
      {correct?<button type="button" onClick={()=>reset(index+1)}>{tr('Continue','مخکې لاړ شئ')}</button>
        :<button type="button" onClick={()=>setFeedback(groups===round.groups&&each===round.each?'correct':'retry')}>{tr('Check the groups','ډلې وګورئ')}</button>}
      <p role="status">{correct?tr('Correct. The groups fit the challenge.','سم دی. ډلې له پوښتنې سره برابرې دي.')
        : feedback==='hint'||feedback==='retry'?round.mode==='array'?tr('Check the number of rows and the number in each row.','د کتارونو شمېر او د هر کتار دانې وګورئ.')
          :tr('Keep the given number fixed. Adjust the other number until the total matches.','هغه شمېره هماغسې وساتئ چې درکړل شوې ده. بله شمېره بدله کړئ چې ټول شمېر برابر شي.') : ''}</p>
    </>}
  </article>
}
