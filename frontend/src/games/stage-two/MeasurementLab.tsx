import {useState} from 'react'
import type {Language} from '../../platform/api'
import {Checks,Stepper,Workshop} from './Workshop'
import type {Translate} from './Workshop'
const rounds=[
  {mode:'length',start:2,target:6},
  {mode:'length',start:1,target:8},
  {mode:'draw',start:3,target:8},
  {mode:'mass',start:0,target:7},
  {mode:'mass',start:0,target:4},
  {mode:'capacity',start:0,target:6},
  {mode:'scale',start:0,target:7},
] as const

function Round({index,tr,done}: {index:number;tr:Translate;done:()=>void}) {
  const config=rounds[index]
  const [position,select]=useState<number>(config.start)
  const [estimate,setEstimate]=useState<number>()
  const [reading,setReading]=useState(0)
  const mass=config.mode==='mass'
  const capacity=config.mode==='capacity'
  const scale=config.mode==='scale'
  const track=!mass&&!capacity
  const stepLabel=mass?tr('Test weights','د تلې وزنونه'):capacity?tr('Scoops','کاچوغې'):tr('Endpoint','د کرښې سر')

  return <>
    <legend>{mass?tr('Add weights until the scale balances.','وزنونه زیات کړئ تر څو تله برابره شي.')
      :capacity?tr('Fill the container exactly to the top mark.','لوښی تر پاسنۍ نښې پورې پوره ډک کړئ.')
        :scale?tr('Read the pointer between the labelled marks.','د نښو تر منځ اشاره ولولئ.')
          :config.mode==='draw'?tr('Draw a line five centimetres long from the marked start.','له نښه شوي ځایه پنځه سانتي متره کرښه وباسئ.')
            :tr('Estimate, then move the ruler endpoint to the object end and read its length.','لومړی اټکل وکړئ. د خطکش سر د شي تر پایه یوسئ او اوږدوالی یې ولولئ.')}</legend>
    {track && <div className="workshop-board" dir="ltr">
      {scale ? <p>{tr('Large marks are five units apart.','غټې نښې پنځه پنځه برخې لرې دي.')}</p> : <p>{tr('Start mark','د پیل نښه')} {config.start}</p>}
      <div className="workshop-track" aria-label={tr('Measurement scale from zero to ten','له صفره تر لسو د اندازې نښې')}>
        <mark style={{left:`${(scale?config.target:position)*10}%`}} aria-hidden="true">▼</mark>
        {Array.from({length:11},(_,i)=><span key={i}>{!scale || i%5===0?i:'|'}</span>)}
      </div>
      {(config.mode==='length'||config.mode==='draw')&&<div className="workshop-strip" aria-label={tr('Length demonstration','د اوږدوالي بېلګه')}>
        <span style={{width:`${config.start*10}%`}}/>
        <span style={{background:'#77bea0',width:`${((config.mode==='draw'?position:config.target)-config.start)*10}%`}}/>
      </div>}
    </div>}
    {mass && <div className="workshop-board" aria-label={tr('Balance display','د تلې انځور')}>
      <svg role="img" viewBox="0 0 280 110" aria-label={position===config.target?tr('Balanced','برابره'):position<config.target?tr('Object side lower','د شي خوا ښکته ده'):tr('Weight side lower','د وزن خوا ښکته ده')}>
        <path d="M140 45L112 100h56z" fill="#b2cfb9"/><g transform={`rotate(${position===config.target?0:position<config.target?-12:12} 140 45)`}><path d="M30 45h220" stroke="#315744" strokeWidth="5"/><rect x="35" y="25" width="40" height="20" fill="#b35b1c"/><rect x="205" y={45-position*3} width="40" height={position*3} fill="#448b68"/></g>
      </svg>
    </div>}
    {capacity && <div className="workshop-board">
      <svg role="img" viewBox="0 0 240 120" aria-label={tr('Filled scoops','ډکې کاچوغې')+' '+position}>
        <path d="M55 12v96h130V12" fill="none" stroke="#315744" strokeWidth="4"/>
        <rect x="57" y={107-position*11} width="126" height={position*11} fill="#79b9d4"/>
        <path d="M56 41h128" stroke="#315744" strokeDasharray="4 4"/>
      </svg>
    </div>}
    {config.mode==='length'&&<fieldset>
      <legend>{tr('Choose an estimate before measuring','له اندازې مخکې اټکل وکړئ')}</legend>
      {[config.target-config.start-2,config.target-config.start,config.target-config.start+2].map(n=><button type="button" key={n} aria-pressed={estimate===n} onClick={()=>setEstimate(n)}>{n}</button>)}
    </fieldset>}
    {!scale&&<Stepper tr={tr} label={stepLabel} min={config.start} max={10} value={position} onChange={select}/>}
    {(scale||config.mode==='length')&&<Stepper tr={tr} label={tr('Your reading','ستاسو اندازه')} min={0} max={10} value={reading} onChange={setReading}/>}
    <Checks done={done} tr={tr} hint={mass?['Watch which side is lower. Add or remove one weight.','وګورئ کومه خوا ښکته ده. یو وزن زیات یا کم کړئ.']
      :capacity?['Each scoop raises the water by one step.','هره کاچوغه اوبه یوه نښه پورته کوي.']
        :['Count spaces between marks, rather than the marks themselves.','د نښو تر منځ تش ځایونه وشمېرئ.']}
      validate={()=>scale?reading===config.target:position===config.target&&(config.mode!=='length'||(estimate!==undefined&&reading===config.target-config.start))}/>
  </>
}
export default function MeasurementLab({language}: {language:Language}) {
  return <Workshop title={['Measurement Laboratory','د اندازې کارځای']} language={language} round={props=><Round {...props}/>}/>
}
