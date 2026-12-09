import {useState} from 'react'
import type {Language} from '../../platform/api'
import {Checks,Stepper,Workshop} from './Workshop'
import type {Translate} from './Workshop'
const mirrors=[{fixed:[0,4,5],target:[3,6,7]},{fixed:[0,1,5],target:[3,2,6]},{fixed:[0,1,5],target:[12,13,9]}]
const paths=[{start:12,target:3,moves:3},{start:1,target:14,moves:4}]
function Round({index,tr,done}: {index:number;tr:Translate;done:()=>void}) {
  const [cells,setCells]=useState<number[]>([])
  const [turns,setTurns]=useState(0)
  const [matches,setMatches]=useState(1)
  const [direction,setDirection]=useState(1)
  const [position,setPosition]=useState(index>=5?paths[index-5].start:0)
  const [visited,setVisited]=useState<number[]>([])
  if(index<3) {
    const round=mirrors[index]
    const horizontal=index===2
    return <>
      <legend>{horizontal?tr('Reflect below the horizontal mirror line.','د هوارې هندارې لاندې انعکاس جوړ کړئ.'):tr('Place the reflected squares across the vertical mirror line.','د هندارې بل لوري ته د خانو انعکاس جوړ کړئ.')}</legend>
      <div className="workshop-grid" dir="ltr" style={{gridTemplateColumns:'repeat(4,1fr)'}}>
        {Array.from({length:horizontal?16:12},(_,id)=><button type="button" key={id} disabled={horizontal?id<8:id%4<2}
          style={{borderInlineStart:!horizontal&&id%4===2?'4px solid #315744':undefined,borderBlockStart:horizontal&&id>=8&&id<12?'4px solid #315744':undefined}}
          aria-label={tr('Cell ','خانه ')+(id+1)} aria-pressed={round.fixed.includes(id)||cells.includes(id)}
          onClick={()=>setCells(cells.includes(id)?cells.filter(c=>c!==id):[...cells,id])}>{round.fixed.includes(id)||cells.includes(id)?'■':'·'}</button>)}
      </div>
      <Checks done={done} tr={tr} hint={horizontal?['Stay in the same column and reflect down across the line.','په هماغه ستنه کې د کرښې لاندې انعکاس جوړ کړئ.']:['Stay in the same row and count equal spaces from the mirror.','په هماغه کتار کې د هندارې دواړو غاړو ته برابر واټن وګورئ.']}
        validate={()=>cells.length===round.target.length&&round.target.every(id=>cells.includes(id))}/>
    </>
  }
  if(index<5) return <>
    <legend>{index===3?tr('Turn the long rectangle halfway anticlockwise.','اوږد مستطیل نیم تاو چپ لوري ته وڅرخوئ.')
      :tr('Turn a square once around. Count the matches in a full turn, including the final position.','مربع پوره وڅرخوئ. په پوره تاو کې برابرې بڼې وشمېرئ، وروستی ځای هم وشمېرئ.')}</legend>
    <div className="workshop-shape"><svg viewBox="0 0 160 140" role="img" aria-label={tr('Rotating shape','څرخېدونکی شکل')}>
      <rect x="32" y={index===3?49:22} width="96" height={index===3?42:96} fill="none" stroke="#315744" strokeDasharray="4 4"/>
      <rect x="32" y={index===3?49:22} width="96" height={index===3?42:96} fill="#77bea0" fillOpacity=".65"
        transform={`rotate(${turns*direction*90} 80 70)`}/>
      <circle cx="80" cy="70" r="3" fill="#315744"/>
    </svg></div>
    <button type="button" aria-pressed={direction===1} onClick={()=>setDirection(1)}>{tr('Clockwise','د ساعت لوري ته')}</button>
    <button type="button" aria-pressed={direction===-1} onClick={()=>setDirection(-1)}>{tr('Anticlockwise','د ساعت پر خلاف')}</button>
    <Stepper tr={tr} label={tr('Quarter turns','څلورمه برخه تاو')} value={turns} min={0} max={4} onChange={setTurns}/>
    {index===4&&<Stepper tr={tr} label={tr('Matches','برابرې بڼې')} value={matches} min={1} max={5} onChange={setMatches}/>}
    <Checks done={done} tr={tr} hint={['Count quarter turns and compare against the dashed outline.','څلورمه برخه تاو وشمېرئ او شکل له نښه شوې کرښې سره وګورئ.']}
      validate={()=>index===3?turns===2&&direction===-1:turns===4&&matches===4}/>
  </>
  const path=paths[index-5]
  const steps:[number,string,string,boolean][]=[
    [-4,'Up','پورته',position>=4], [4,'Down','ښکته',position<12], [-1,'Left','کیڼ',position%4>0], [1,'Right','ښی',position%4<3],
  ]
  return <>
    <legend>{tr('Move to the star. Read your route from the recorded steps.','ستوري ته لاړ شئ. خپله لاره له لیکلو ګامونو ولولئ.')}</legend>
    <div className="workshop-grid" dir="ltr" style={{gridTemplateColumns:'repeat(4,1fr)'}}>
      {Array.from({length:16},(_,i)=><span className="workshop-board" key={i} style={{width:'auto',margin:0,padding:'.3rem'}}
        aria-label={tr('Cell ','خانه ')+(i+1)+(i===position?tr(' player',' لوبغاړی'):i===path.target?tr(' goal',' موخه'):'')}>{i===position?'●':i===path.target?'★':'·'}</span>)}
    </div>
    {steps.map(([n,en,ps,valid])=><button type="button" key={en} disabled={!valid} onClick={()=>{setPosition(position+n);setVisited([...visited,n])}}>{tr(en,ps)}</button>)}
    <p>{visited.map(n=>{const [,en,ps]=steps.find(s=>s[0]===n)!;return tr(en,ps)}).join(' · ')}</p>
    <Checks done={done} tr={tr} hint={['Check the rows and columns. Each arrow moves one square.','کتارونه او ستنې وګورئ. هر غشی یوه خانه ځي.']}
      validate={()=>position===path.target&&visited.length>=path.moves}/>
  </>
}
export default function TurnsMirrors({language}:{language:Language}) {
  return <Workshop title={['Symmetry and Movement','انعکاس، تاو او حرکت']} language={language} round={props=><Round {...props}/>}/>
}
