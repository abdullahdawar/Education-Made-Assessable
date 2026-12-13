import {useState} from 'react'
import type {Language} from '../../platform/api'
import {Checks,Stepper,Workshop} from './Workshop'
import type {Translate} from './Workshop'

const times=[95,250,405,595]
const dates=[{year:2027,month:1,day:9},{year:2027,month:2,day:4}]
const english=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
const pashto=['یکشنبه','دوشنبه','سه شنبه','چهارشنبه','پنجشنبه','جمعه','شنبه']
const units:[string,string][]=[['Hours','ساعتونه'],['Seconds','ثانیې'],['Days','ورځې'],['Minutes','دقیقې']]
const dateFormat=(date:Date,tr:Translate)=>tr(
  new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(date),
  ['جنوري','فبروري','مارچ','اپرېل'][date.getUTCMonth()]+' '+date.getUTCFullYear())
const display=(n:number)=>`${Math.floor(n/60)%12||12}:${String(n%60).padStart(2,'0')}`

function Round({index,tr,done}: {index:number;tr:Translate;done:()=>void}) {
  const [minutes,setMinutes]=useState(60)
  const [month,setMonth]=useState(0)
  const [day,setDay]=useState(0)
  const [order,setOrder]=useState<number[]>([])
  if(index===6) return <>
    <legend>{tr('Place the time units from shortest to longest.','د وخت برخې له لنډې نه تر اوږدې په وار وټاکئ.')}</legend>
    {units.map((unit,i)=><button type="button" key={i} disabled={order.includes(i)} onClick={()=>setOrder([...order,i])}>{tr(...unit)}</button>)}
    <ol>{order.map(id=><li key={id}>{tr(...units[id])}</li>)}</ol>
    <Checks tr={tr} hint={['A minute holds seconds. A day holds hours.','دقیقه ثانیې لري. ورځ ساعتونه لري.']} done={done} validate={()=>order.join() === '1,3,0,2'}/>
  </>
  if(index>=4) {
    const date=dates[index-4]
    const offset=new Date(Date.UTC(date.year,month,1)).getUTCDay()
    const count=new Date(Date.UTC(date.year,month+1,0)).getUTCDate()
    return <>
      <legend>{tr('Find this date','دا نېټه پیدا کړئ')} <bdi>{date.day} {dateFormat(new Date(Date.UTC(date.year,date.month,1)),tr)}</bdi></legend>
      <button type="button" disabled={month===0} onClick={()=>{setMonth(month-1);setDay(0)}}>{tr('Previous month','تېره میاشت')}</button>
      <strong>{dateFormat(new Date(Date.UTC(date.year,month,1)),tr)}</strong>
      <button type="button" disabled={month===3} onClick={()=>{setMonth(month+1);setDay(0)}}>{tr('Next month','بله میاشت')}</button>
      <div className="workshop-grid" style={{gridTemplateColumns:'repeat(7,minmax(0,1fr))'}}>
        {english.map((name,i)=><span key={name} title={tr(name,pashto[i])}>{tr(name,pashto[i]).slice(0,2)}</span>)}
        {Array.from({length:offset},(_,i)=><span aria-hidden="true" key={'empty'+i}/>)}
        {Array.from({length:count},(_,i)=><button type="button" key={i} aria-pressed={day===i+1} onClick={()=>setDay(i+1)}>{i+1}</button>)}
      </div>
      <Checks tr={tr} hint={['Find the month first. Then look for the day number.','لومړی میاشت پیدا کړئ. بیا د ورځې شمېره وګورئ.']} done={done} validate={()=>month===date.month&&day===date.day}/>
    </>
  }
  return <>
    <legend>{tr('Set the analogue clock to','ساعت دې وخت ته برابر کړئ')} <bdi>{display(times[index])}</bdi></legend>
    <div className="workshop-dial" aria-label={tr('Clock currently shows ','اوسنی وخت ')+display(minutes)}>
      {Array.from({length:12},(_,i)=><span key={i} style={{left:`${50+42*Math.sin(i*Math.PI/6)}%`,top:`${50-42*Math.cos(i*Math.PI/6)}%`}}>{i||12}</span>)}
      <i style={{height:'28%',transform:`translateX(-50%) rotate(${180+minutes/2}deg)`}}/>
      <i style={{height:'39%',transform:`translateX(-50%) rotate(${180+minutes*6}deg)`}}/>
    </div>
    <p><bdi>{display(minutes)}</bdi></p>
    <Stepper tr={tr} label={tr('Hour','ساعت')} value={Math.floor(minutes/60)||12} min={1} max={12} onChange={h=>setMinutes((h%12)*60+minutes%60)}/>
    <Stepper tr={tr} label={tr('Minute','دقیقه')} value={minutes%60} min={0} max={55} step={5} onChange={m=>setMinutes(Math.floor(minutes/60)*60+m)}/>
    <Checks tr={tr} hint={['The long hand moves in steps of five minutes. The short hand moves with it.','اوږده ستنه پنځه پنځه دقیقې ځي. لنډه ستنه هم ورسره خوځېږي.']} done={done} validate={()=>minutes===times[index]}/>
  </>
}
export default function ClockCalendar({language}: {language:Language}) {
  return <Workshop title={['Interactive Clock and Calendar','ساعت او جنتري']} language={language} round={props=><Round {...props}/>}/>
}
