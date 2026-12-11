import {useState} from 'react'
import type {Language} from '../../platform/api'
import {Checks, Workshop} from './Workshop'
import type {Translate} from './Workshop'

const rounds = [
  {target:1,total:4,mode:'partition'},
  {target:3,total:4,mode:'strip'},
  {target:2,total:8,mode:'share'},
  {target:6,total:12,mode:'share'},
  {target:9,total:12,mode:'share'},
  {target:2,total:4,mode:'equivalent'},
  {target:5,total:8,mode:'combine'},
] as const
function Round({index,tr,done}: {index:number;tr:Translate;done:()=>void}) {
  const round=rounds[index]
  const [equal,setEqual]=useState<boolean>()
  const [pieces,setPieces]=useState<number[]>([])
  const set=round.mode==='share'
  const hints = tr('Compare the size of the parts before choosing.','له ټاکلو مخکې د برخو اندازه پرتله کړئ.')
  function toggle(i:number) {setPieces(prev=>prev.includes(i)?prev.filter(v=>v!==i):[...prev,i])}
  return <>
    <legend>{round.mode==='partition'?tr('Make four equal parts and select one quarter.','څلور برابرې برخې جوړې کړئ او یوه څلورمه برخه وټاکئ.')
      :round.mode==='equivalent'?tr('Match the shaded half using quarters.','له څلورمو برخو هماغه رنګ شوې نیمایي جوړه کړئ.')
        :round.mode==='combine'?tr('Show one whole and one quarter. Fill the first strip before starting the second.','یو بشپړ او یوه څلورمه برخه وښیئ. لومړۍ پټه تر دویمې مخکې ډکه کړئ.')
          :index===1?tr('Shade three quarters.','درې څلورمې برخې رنګ کړئ.')
            :index===2?tr('Pick one quarter of eight counters.','د اتو دانو یوه څلورمه برخه وټاکئ.')
              :index===3?tr('Pick one half of twelve counters.','د دولسو دانو نیمایي وټاکئ.')
                :tr('Pick three quarters of twelve counters.','د دولسو دانو درې څلورمې برخې وټاکئ.')}</legend>
    {round.mode==='partition' && <div className="workshop-row">
      <button type="button" aria-pressed={equal===true} onClick={()=>{setEqual(true);setPieces([])}}>{tr('Equal cut','برابر وېش')}</button>
      <button type="button" aria-pressed={equal===false} onClick={()=>{setEqual(false);setPieces([])}}>{tr('Unequal cut','نابرابر وېش')}</button>
    </div>}
    {round.mode==='equivalent' && <div className="workshop-strip" aria-label={tr('One half shaded','نیمایي رنګ شوې')}><span style={{width:'50%',background:'#448b68'}}/><span style={{width:'50%'}}/></div>}
    {(equal!==undefined||round.mode!=='partition') && Array.from({length:round.mode==='combine'?2:1},(_,row)=>
      <div key={row} className={set?'workshop-row':'workshop-strip'}>
        {Array.from({length:round.mode==='combine'?4:round.total},(_,col)=>{
          const id=4*row+col
          return <button type="button" key={id} aria-label={tr(set?'Counter ':'Piece ',set?'دانه ':'برخه ')+(id+1)}
            aria-pressed={pieces.includes(id)} style={set?{}:{flex:equal===false&&col===0?2:1}} onClick={()=>toggle(id)}>
            {set?'●':col+1}
          </button>
        })}
      </div>)}
    <p>{hints}</p>
    <Checks tr={tr} hint={['Find a single share first. Compare the selected pieces with the whole.','لومړی یوه برخه پیدا کړئ. ټاکلې برخې له ټول سره پرتله کړئ.']}
      done={done} validate={()=>pieces.length===round.target
        && (round.mode!=='partition'||equal===true)
        && (round.mode!=='combine'||[0,1,2,3].every(i=>pieces.includes(i)))}/>
  </>
}
export default function FractionWorkshop({language}: {language:Language}) {
  return <Workshop title={['Fraction Workshop','د برخو کارځای']} language={language}
    round={props=><Round {...props}/>}/>
}
