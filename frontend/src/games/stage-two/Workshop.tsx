import {useState} from 'react'
import type {ReactNode} from 'react'
import {pick} from '../../platform/api'
import type {Language} from '../../platform/api'
import './workshop.css'

export type Pair = [string,string]
export type Translate = (en:string,ps:string)=>string
type RoundProps = {index:number; tr:Translate; done:()=>void}
export function Workshop({title,language,round}: {title:Pair;language:Language;round:(props:RoundProps)=>ReactNode}) {
  const [index,setIndex]=useState(0)
  const [version,setVersion]=useState(0)
  const [solved,setSolved]=useState(false)
  const tr:Translate=(en,ps)=>pick(language,en,ps)
  function reset(next:number) {setIndex(next);setVersion(v=>v+1);setSolved(false)}
  return <article className="platform-panel stage-two-workshop">
    <h3>{tr(...title)}</h3>
    {index===7 ? <>
      <p role="status">{tr('You finished all seven rounds.','تاسو اووه واړه پړاوونه پوره کړل.')}</p>
      <button type="button" onClick={()=>reset(0)}>{tr('Play again','بیا لوبه وکړئ')}</button>
    </> : <>
      <progress aria-label={tr('Round progress','د پړاوونو شمېر')} value={index+1} max={7}/>
      <p>{index+1} / 7</p>
      <fieldset key={version} disabled={solved}>{round({index,tr,done:()=>setSolved(true)})}</fieldset>
      <button type="button" onClick={()=>reset(index)}>{tr('Reset round','پړاو بیا پیل کړئ')}</button>
      {solved && <>
        <p role="status">{tr('Correct.','سم دی.')}</p>
        <button type="button" onClick={()=>reset(index+1)}>{tr('Continue','مخکې لاړ شئ')}</button>
      </>}
    </>}
  </article>
}

export function Checks({tr,hint,validate,done}: {tr:Translate;hint:Pair;validate:()=>boolean;done:()=>void}) {
  const [message,setMessage]=useState<'hint'|'retry'|null>(null)
  return <>
    <button type="button" onClick={()=>setMessage('hint')}>{tr('Hint','اشاره')}</button>
    <button type="button" onClick={()=>{if(validate()){setMessage(null);done()}else setMessage('retry')}}>{tr('Check','وګورئ')}</button>
    {message && <p role="status">{message==='retry' && tr('Try again. ','بیا هڅه وکړئ. ')}{tr(...hint)}</p>}
  </>
}

export function Stepper({label,value,min,max,step=1,onChange,tr}: {
  label:string;value:number;min:number;max:number;step?:number;onChange:(n:number)=>void;tr:Translate
}) {
  return <div className="workshop-stepper">
    <span>{label} <bdi>{value}</bdi></span>
    <button type="button" disabled={value-step<min} aria-label={tr('Decrease ','کم کړئ ')+label} onClick={()=>onChange(value-step)}>−</button>
    <button type="button" disabled={value+step>max} aria-label={tr('Increase ','زیات کړئ ')+label} onClick={()=>onChange(value+step)}>+</button>
  </div>
}
