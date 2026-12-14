import {useState} from 'react'
import type {Language} from '../../platform/api'
import {Checks,Stepper,Workshop} from './Workshop'
import type {Translate} from './Workshop'
const solids={
  cube:{name:['Cube','مکعب'],faces:6,edges:12,vertices:8,points:'30,38 85,18 140,38 140,99 85,122 30,99',lines:'M30 38L85 59L140 38M85 59v63'},
  prism:{name:['Triangular prism','مثلثي منشور'],faces:5,edges:9,vertices:6,points:'24,101 59,46 113,20 134,84 80,110',lines:'M24 101L80 110L59 46M80 110L134 84'},
} as const
const targetSides=[3,4,5]
function Round({index,tr,done}: {index:number;tr:Translate;done:()=>void}) {
  const [sides,setSides]=useState(3)
  const [turn,setTurn]=useState(0)
  const [radius,setRadius]=useState(1)
  const [faces,setFaces]=useState(0)
  const [edges,setEdges]=useState(0)
  const [vertices,setVertices]=useState(0)
  const [solid,setSolid]=useState<keyof typeof solids>('cube')
  const points=Array.from({length:sides},(_,i)=>{
    const angle=i*2*Math.PI/sides-Math.PI/2
    return `${80+47*Math.cos(angle)},${70+47*Math.sin(angle)}`
  }).join(' ')
  const draw=(content:React.ReactNode,label:string)=><div className="workshop-shape"><svg role="img" aria-label={label} viewBox="0 0 160 140">{content}</svg></div>
  if(index<3) return <>
    <legend>{tr('Build a regular polygon with this many sides and vertices','د دې شمېر غاړو او څوکو لرونکی برابر شکل جوړ کړئ')} <bdi>{targetSides[index]}</bdi></legend>
    {draw(<polygon points={points} fill="#77bea0" stroke="#315744" strokeWidth="3"/>,tr('Regular polygon with ','برابر شکل، غاړې ')+sides)}
    <Stepper tr={tr} label={tr('Sides','غاړې')} value={sides} min={3} max={7} onChange={setSides}/>
    <Checks done={done} tr={tr} hint={['Every straight side meets the next at one vertex.','هره نېغه غاړه له بلې سره په یوه څوکه کې یو ځای کېږي.']} validate={()=>sides===targetSides[index]}/>
  </>
  if(index===3) return <>
    <legend>{tr('Turn the triangle one quarter turn. It will still have three sides.','مثلث څلورمه برخه وڅرخوئ. بیا هم درې غاړې لري.')}</legend>
    {draw(<polygon points="80,20 38,108 122,108" fill="#77bea0" transform={`rotate(${turn*90} 80 70)`}/>,tr('Triangle','مثلث'))}
    <Stepper tr={tr} label={tr('Quarter turns','څلورمه برخه تاو')} value={turn} min={0} max={3} onChange={setTurn}/>
    <Checks done={done} tr={tr} hint={['One quarter turn is one step.','څلورمه برخه تاو یو ګام دی.']} validate={()=>turn===1}/>
  </>
  if(index===4) return <>
    <legend>{tr('Extend the test radius until it reaches the circle edge.','کرښه له منځ نه د دایرې تر څنډې ورسوئ.')}</legend>
    {draw(<><circle cx="80" cy="70" r="48" fill="#edf8ef" stroke="#315744" strokeWidth="3"/><path d="M80 70V22" stroke="#315744" strokeDasharray="3 4"/><path d={`M80 70H${80+12*radius}`} stroke="#b35b1c" strokeWidth="4"/><circle cx="80" cy="70" r="4" fill="#315744"/></>,tr('Circle with two radii','دایره له دوو کرښو سره'))}
    <Stepper tr={tr} label={tr('Length','اوږدوالی')} value={radius} min={1} max={5} onChange={setRadius}/>
    <Checks done={done} tr={tr} hint={['Both lines should reach the edge and be the same length.','دواړه کرښې باید څنډې ته ورسېږي او یو شان اوږدې وي.']} validate={()=>radius===4}/>
  </>
  const target=index===5?'cube':'prism'
  const shape=solids[solid]
  return <>
    <legend>{index===5?tr('Choose the solid shaped like a cube-shaped gift box. Then record its properties.','د ډالۍ د مکعب بکس په شان شکل وټاکئ. بیا یې مخونه، څنډې او څوکې ولیکئ.')
      :tr('Choose the solid with triangle ends, like a tent. Record its properties.','هغه شکل وټاکئ چې د کېږدۍ په شان مثلثي سرونه لري. بیا یې ځانګړنې ولیکئ.')}</legend>
    {Object.entries(solids).map(([id,model])=><button type="button" key={id} aria-pressed={solid===id} onClick={()=>setSolid(id as keyof typeof solids)}>{tr(model.name[0],model.name[1])}</button>)}
    {draw(<><polygon points={shape.points} fill="#77bea0" stroke="#315744" strokeWidth="3"/><path d={shape.lines} fill="none" stroke="#315744" strokeWidth="3"/>{solid==='prism'&&<path d="M24 101L78 75L113 20M78 75L134 84" fill="none" stroke="#315744" strokeDasharray="4 4"/>}</>,tr(shape.name[0],shape.name[1]))}
    <Stepper tr={tr} label={tr('Faces','مخونه')} value={faces} min={0} max={9} onChange={setFaces}/>
    <Stepper tr={tr} label={tr('Edges','څنډې')} value={edges} min={0} max={15} onChange={setEdges}/>
    <Stepper tr={tr} label={tr('Vertices','څوکې')} value={vertices} min={0} max={10} onChange={setVertices}/>
    <Checks done={done} tr={tr} hint={['Include hidden parts. Count the matching ends and the faces that join them.','پټې برخې هم وشمېرئ. برابر سرونه او ورسره نښتي مخونه وګورئ.']}
      validate={()=>solid===target&&faces===shape.faces&&edges===shape.edges&&vertices===shape.vertices}/>
  </>
}
export default function ShapeExplorer({language}: {language:Language}) {
  return <Workshop title={['Shape Explorer','شکلونه راوسپړئ']} language={language} round={props=><Round {...props}/>}/>
}
