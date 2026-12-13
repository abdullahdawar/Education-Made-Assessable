import {useState} from 'react'
import type {Language} from '../../platform/api'
import {Checks,Stepper,Workshop} from './Workshop'
import type {Translate} from './Workshop'
const rounds=[
  {mode:'table'}, {mode:'tally'}, {mode:'picture'}, {mode:'blocks'},
] as const
const observations=['●','▲','●','●','▲','●']
const goal=[4,2]
const objects=[
  {title:['green circle','شنه دایره'],icon:'●',category:0},
  {title:['orange circle','نارنجي دایره'],icon:'●',category:1},
  {title:['green triangle','شنه مثلث'],icon:'▲',category:2},
  {title:['orange triangle','نارنجي مثلث'],icon:'▲',category:3},
] as const
const regions=[['Both','دواړه'],['Circle only','یوازې دایره'],['Green only','یوازې شین'],['Neither','هېڅ یو']] as const

function Round({index,tr,done}: {index:number;tr:Translate;done:()=>void}) {
  const [counts,setCounts]=useState([0,0])
  const [seen,setSeen]=useState(0)
  const [places,setPlaces]=useState<Record<number,number>>({})
  const [object,select]=useState(0)
  const [finding,setFinding]=useState<number>()
  if(index===4||index===5) {
    const venn=index===4
    return <>
      <legend>{venn?tr('Sort each object into the right region for circle and green.','هر شی د دایرې او شین رنګ سمې سیمې ته یوسئ.')
        :tr('Fill the Carroll table. Check colour and shape for every object.','د کارول جدول ډک کړئ. د هر شي رنګ او شکل وګورئ.')}</legend>
      {objects.map((item,i)=><button key={i} type="button" aria-pressed={object===i} onClick={()=>select(i)}>{tr(item.title[0],item.title[1])}</button>)}
      <div className={'workshop-grid data-regions '+(venn?'data-venn':'')} style={{gridTemplateColumns:'repeat(2,minmax(0,1fr))'}}>
        {regions.map((region,i)=><button key={i} type="button" aria-label={venn?tr(region[0],region[1]):tr('Place in ','کېږدئ ')+tr(objects[i].title[0],objects[i].title[1])} onClick={()=>setPlaces({...places,[object]:i})}>
          {venn?tr(region[0],region[1]):tr(objects[i].title[0],objects[i].title[1])}
          <span>{objects.map((item,j)=>places[j]===i?<span key={j} style={{color:j%2===0?'#26744a':'#a25b14'}} aria-label={tr(item.title[0],item.title[1])}>{item.icon} </span>:null)}</span>
        </button>)}
      </div>
      <Checks tr={tr} done={done} hint={['Ask whether the item meets both rules, only one rule, or neither.','وګورئ چې شی دواړه قاعدې، یوه قاعده یا هېڅ قاعده پوره کوي.']}
        validate={()=>objects.every((item,i)=>places[i]===item.category)}/>
    </>
  }
  if(index===6) return <>
    <legend>{tr('Two groups fetched the same basket. Which finding says something about changing results?','دوو ډلو هماغه ټوکرۍ وکاروله. کومه خبره د پایلو بدلون ښيي؟')}</legend>
    <p>{tr('On Monday: three circles. On Tuesday: five circles.','دوشنبه درې دایرې. سه شنبه پنځه دایرې.')}</p>
    {[[tr('There were more circles on Tuesday.','سه شنبه ډېرې دایرې وې.'),0],
      [tr('The same number was counted each day.','هره ورځ هماغومره دایرې وشمېرل شوې.'),1]].map(([label,id])=>
      <button type="button" key={id} aria-pressed={finding===id} onClick={()=>setFinding(Number(id))}>{label}</button>)}
    <Checks tr={tr} done={done} hint={['Compare the counts recorded on each day.','د دواړو ورځو شمېرې پرتله کړئ.']} validate={()=>finding===0}/>
  </>
  const round=rounds[index]
  const displays={table:['Table','جدول'],tally:['Tally marks','د شمېر نښې'],picture:['Pictogram','انځوریزه بڼه'],blocks:['Block graph','د خانو ګراف']} as const
  const display=displays[round.mode]
  return <>
    <legend>{tr('Record each observation in the requested display.','هره لیدنه په غوښتل شوې بڼه ثبت کړئ.')}</legend>
    <button type="button" disabled={seen===observations.length} onClick={()=>setSeen(seen+1)}>{tr('Observe next','بل شی وګورئ')}</button>
    <p aria-label={tr('Observations','لیدنې')}>{observations.slice(0,seen).join(' ')}</p>
    <p>{tr('Display','ښودنه')} · {tr(display[0],display[1])}</p>
    <table><thead><tr><th scope="col">{tr('Category','ډله')}</th><th scope="col">{tr('Record','ثبت')}</th></tr></thead>
      <tbody>{counts.map((count,i)=><tr key={i}><th scope="row">{i===0?tr('Circles','دایرې'):tr('Triangles','مثلثونه')}</th>
        <td>{round.mode==='table'?count:round.mode==='tally'?Array.from({length:Math.floor(count/5)},()=> '||||/ ').join('')+'|'.repeat(count%5)
          :Array.from({length:count},(_,j)=>round.mode==='picture'?<span key={j}>{i===0?'●':'▲'} </span>:<span key={j} className={'workshop-datum '+(i?'alt':'')} aria-label={tr('One observation','یوه لیدنه')}/>)}</td>
      </tr>)}</tbody>
    </table>
    {counts.map((count,i)=><Stepper key={i} label={i===0?tr('Circles','دایرې'):tr('Triangles','مثلثونه')} value={count} min={0} max={9} tr={tr}
      onChange={n=>setCounts(counts.map((v,j)=>i===j?n:v))}/>)}
    <Checks tr={tr} done={done} hint={['Count one category at a time. Each observed item needs one mark.','هر ځل یوه ډله وشمېرئ. هر لیدل شوی شی یوه نښه غواړي.']}
      validate={()=>seen===observations.length&&goal.every((n,i)=>n===counts[i])}/>
  </>
}
export default function DataExplorer({language}:{language:Language}) {
  return <Workshop title={['Data Explorer','معلومات راوسپړئ']} language={language} round={props=><Round {...props}/>}/>
}
