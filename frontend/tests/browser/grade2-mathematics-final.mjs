import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'

const tools=process.env.EMA_PLAYWRIGHT_ROOT || '../Education-Made-Assessable-platform-v2/output/local/browser-tools'
const {chromium}=createRequire(resolve(tools,'package.json'))('playwright')
const origin=process.env.EMA_BROWSER_URL || 'http://127.0.0.1:5196'
const browser=await chromium.launch({executablePath:process.env.EMA_CHROME_PATH})
const add=(label,n)=>Array.from({length:n},()=>label)
const pieces=(label,nums)=>nums.map(x=>label+' '+x)
const inputs={
  fractions:[['Equal cut','Piece 1'],pieces('Piece',[1,2,3]),pieces('Counter',[1,2]),pieces('Counter',[1,2,3,4,5,6]),
    pieces('Counter',[1,2,3,4,5,6,7,8,9]),pieces('Piece',[1,2]),pieces('Piece',[1,2,3,4,5])],
  'time-calendars':[[...add('Increase Minute',7)],[...add('Increase Hour',3),...add('Increase Minute',2)],
    [...add('Increase Hour',5),...add('Increase Minute',9)],[...add('Increase Hour',8),...add('Increase Minute',11)],
    ['Next month','9'],['Next month','Next month','4'],['Seconds','Minutes','Hours','Days']],
  'shapes-world':[[],add('Increase Sides',1),add('Increase Sides',2),['Increase Quarter turns'],add('Increase Length',3),
    [...add('Increase Faces',6),...add('Increase Edges',12),...add('Increase Vertices',8)],
    ['Triangular prism',...add('Increase Faces',5),...add('Increase Edges',9),...add('Increase Vertices',6)]],
  measurements:[['4',...add('Increase Endpoint',4),...add('Increase Your reading',4)],
    ['7',...add('Increase Endpoint',7),...add('Increase Your reading',7)],add('Increase Endpoint',5),
    add('Increase Test weights',7),add('Increase Test weights',4),add('Increase Scoops',6),add('Increase Your reading',7)],
  'turns-mirrors':[pieces('Cell',[4,7,8]),pieces('Cell',[4,3,7]),pieces('Cell',[13,14,10]),
    ['Anticlockwise',...add('Increase Quarter turns',2)],[...add('Increase Quarter turns',4),...add('Increase Matches',3)],
    ['Up','Up','Up','Right','Right','Right'],['Down','Down','Down','Right']],
  'classroom-data':Array.from({length:4},()=>
    [...add('Observe next',6),...add('Increase Circles',4),...add('Increase Triangles',2)]),
  'patterns-chance':[['Circle'],['Triangle'],['Triangle']],
}
inputs['classroom-data'].push(
  ['green circle','Both','orange circle','Circle only','green triangle','Green only','orange triangle','Neither'],
  ['green circle','Place in green circle','orange circle','Place in orange circle','green triangle','Place in green triangle','orange triangle','Place in orange triangle'],
  ['There were more circles on Tuesday.'])
const labels={
  fractions:'د برخو کارځای','time-calendars':'ساعت او جنتري','shapes-world':'شکلونه راوسپړئ',
  measurements:'د اندازې کارځای','turns-mirrors':'انعکاس، تاو او حرکت','classroom-data':'معلومات راوسپړئ',
  'patterns-chance':'د بڼو او چانس کارځای',
}
try {
  const stateFile=process.env.EMA_GRADE2_TEST_STATE
  const reuse=process.argv.includes('--games-only')
  if(reuse) assert.ok(stateFile,'Set EMA_GRADE2_TEST_STATE to a private completed test session')
  const initial=await browser.newContext(reuse?{storageState:stateFile}:{})
  async function api(path,method='GET',data,status=200) {
    const send=()=>initial.request.fetch(origin+'/api/v2'+path,{method,data,headers:method==='GET'?{}:{Origin:origin}})
    let response=await send()
    if(response.status()===429){
      await delay((Number(response.headers()['retry-after'])+1)*1000)
      response=await send()
    }
    assert.equal(response.status(),status,path)
    const body=await response.text()
    assert.doesNotMatch(body,/"(?:answer|rubric|fingerprint)"\s*:/u)
    return JSON.parse(body)
  }
  const {subjects}=await api('/grades/2/subjects')
  const course='/courses/'+subjects.find(s=>s.slug==='mathematics').id
  const {units}=await api(course)
  assert.equal(units.length,13)
  if(!reuse){
    const exams=await api(course+'/examinations')
    assert.equal(exams.length,2)
    for(const exam of exams){
      const attempt=await api('/assessments/'+exam.id+'/attempts','POST',{},201)
      assert.equal(attempt.questions.length,13)
      await api('/attempts/'+attempt.id+'/submit','POST',{responses:{[attempt.questions[0].id]:'A worked explanation.'}})
    }
    assert.equal((await api(course)).units[0].completedCount,0)
    for(const [i,unit] of units.entries()){
      const content=await api('/units/'+unit.id)
      const resources=content.resources
      for(const locale of ['en','ps']){
        assert.equal(resources.filter(r=>r.kind==='homework'&&r.language===locale).length,7)
        const note=resources.find(r=>r.kind==='notes'&&r.language===locale)
        const response=await initial.request.get(origin+note.url)
        assert.equal(response.status(),200)
        assert.equal((await response.body()).subarray(0,4).toString(),'%PDF')
      }
      const tests=await api('/units/'+unit.id+'/assessments')
      assert.equal(tests.length,3)
      const next=units[i+1]
      if(!next) continue
      await api('/units/'+next.id,'GET',undefined,403)
      assert.equal((await initial.request.get(origin+`/api/v2/units/${next.id}/resources/review-notes-ps`)).status(),403)
      for(const [j,test] of tests.slice(0,2).entries()){
        const attempt=await api('/assessments/'+test.id+'/attempts','POST',{},201)
        await api('/attempts/'+attempt.id+'/submit','POST',{responses:{[attempt.questions[0].id]:'1'}})
        if(j===0) await api('/units/'+next.id,'GET',undefined,403)
      }
      assert.equal((await api(course)).units[i].completedCount,2)
      await api('/units/'+next.id)
    }
    console.log('PASS 13 units · resources, protected assessments, 12 progression transitions and independent cumulative exams')
  }
  const state=await initial.storageState(!reuse && stateFile?{path:stateFile}:{})
  await initial.close()
  for(const width of [390,1440]){
    const session=await browser.newContext({storageState:state,viewport:{width,height:940},hasTouch:width===390})
    try {
      for(const [slug,rounds] of Object.entries(inputs)){
        const id=units.find(u=>u.slug===slug).id
        const page=await session.newPage()
        await page.goto(origin+'/units/'+id+'#activities')
        await page.getByRole('button',{name:'EN',exact:true}).click()
        const game=page.locator('.stage-two-workshop')
        async function press(name){
          const button=game.getByRole('button',{name,exact:true}).first()
          if(width===390) await button.tap()
          else await button.press('Space')
        }
        // On a configuration whose initial state is incomplete, confirm the hint and failed check.
        if(slug!=='shapes-world'){
          await press('Check')
          await game.getByRole('status').getByText(/Try again/).waitFor()
          await press('Hint')
          await press('Reset round')
        }
        for(let index=0;index<7;index++){
          if(slug==='patterns-chance'&&index>=3){
            for(let i=0;i<[4,6,8,10][index-3];i++) await press('Run a trial')
            const results=await game.locator('ol li').allTextContents()
            for(const result of results) await press(result==='●'?'Increase Circle tally':'Increase Triangle tally')
            await press('No, either result can occur')
          }else for(const action of rounds[index]) await press(action)
          await press('Check')
          await game.getByText('Correct.',{exact:true}).waitFor({timeout:3000}).catch(async error=>{
            throw new Error(`${slug} round ${index+1} at ${width}: ${await game.innerText()}`,{cause:error})
          })
          await press('Continue')
        }
        await game.getByText('You finished all seven rounds.',{exact:true}).waitFor()
        await press('Play again')
        await page.getByRole('button',{name:'پښتو',exact:true}).click()
        await game.getByRole('heading',{name:labels[slug],exact:true}).waitFor()
        assert.equal(await page.locator('html').getAttribute('dir'),'rtl')
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        await page.close()
        console.log(`PASS ${width}px · ${slug} · seven interactive rounds, replay and RTL`)
      }
    } finally {await session.close()}
  }
} finally {await browser.close()}
