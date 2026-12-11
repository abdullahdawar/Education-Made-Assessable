import {useState} from 'react'
import type {Language} from '../../platform/api'
import {Checks,Stepper,Workshop} from './Workshop'
import type {Translate} from './Workshop'
const patterns=[[0,1,0,1],[1,1,0,1,1,0],[0,0,1,0,0]] as const
const next=[0,1,1] as const
const tries=[4,6,8,10]

function Round({index,tr,done}: {index:number;tr:Translate;done:()=>void}) {
  const [choice,setChoice]=useState<number>()
  const [trials,setTrials]=useState<number[]>([])
  const [tallies,setTallies]=useState([0,0])
  const icon=(v:number)=>v===0?'●':'▲'
  if(index<3) return <>
    <legend>{tr('Complete the repeating pattern.','تکرار شوې بڼه پوره کړئ.')}</legend>
    <p className="workshop-row">{patterns[index].map((n,i)=><span key={i} className={'workshop-datum '+(n?'alt':'')}>{icon(n)}</span>)} <bdi>{choice===undefined?'?':icon(choice)}</bdi></p>
    {[0,1].map(n=><button type="button" key={n} aria-pressed={choice===n} onClick={()=>setChoice(n)}>{tr(n===0?'Circle':'Triangle',n===0?'دایره':'مثلث')}</button>)}
    <Checks tr={tr} done={done} hint={['Find the shortest part that repeats.','هغه لنډه برخه پیدا کړئ چې بیا بیا راځي.']} validate={()=>choice===next[index]}/>
  </>
  const count=tries[index-3]
  return <>
    <legend>{tr('Run the two-outcome experiment and tally both results.','د دوو پایلو ازموینه وکړئ او دواړه پایلې وشمېرئ.')}</legend>
    <button type="button" disabled={trials.length===count} onClick={()=>setTrials([...trials,Math.random()<.5?0:1])}>{tr('Run a trial','یو ځل وازمویئ')}</button>
    <p>{tr('Trials','ازموینې')} {trials.length} / {count}</p>
    <ol className="workshop-row">{trials.map((n,i)=><li key={i} aria-label={tr(n===0?'Circle':'Triangle',n===0?'دایره':'مثلث')}>{icon(n)}</li>)}</ol>
    {tallies.map((total,i)=><Stepper key={i} label={tr(i===0?'Circle tally':'Triangle tally',i===0?'د دایرو شمېر':'د مثلثونو شمېر')}
      value={total} min={0} max={count} tr={tr} onChange={n=>setTallies(tallies.map((v,j)=>i===j?n:v))}/>)}
    <fieldset>
      <legend>{tr('Can you be certain what the next trial will show?','ایا په ډاډ ویلای شئ چې بله پایله به څه وي؟')}</legend>
      <button type="button" aria-pressed={choice===0} onClick={()=>setChoice(0)}>{tr('Yes, the pattern always repeats','هو، بڼه تل تکرارېږي')}</button>
      <button type="button" aria-pressed={choice===1} onClick={()=>setChoice(1)}>{tr('No, either result can occur','نه، دواړه پایلې کېدای شي')}</button>
    </fieldset>
    <Checks tr={tr} done={done} hint={['Count each shape in the record. The next trial can have either outcome.','په ثبت کې هر شکل وشمېرئ. په بل ځل کې هره یوه پایله راتلای شي.']}
      validate={()=>trials.length===count&&choice===1&&tallies.every((n,i)=>n===trials.filter(v=>v===i).length)}/>
  </>
}
export default function PatternChanceLab({language}:{language:Language}) {
  return <Workshop title={['Pattern and Probability Laboratory','د بڼو او چانس کارځای']} language={language} round={props=><Round {...props}/>}/>
}
