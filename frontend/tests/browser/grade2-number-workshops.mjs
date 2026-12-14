import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'

const root = process.env.EMA_PLAYWRIGHT_ROOT || '../Education-Made-Assessable-platform-v2/output/local/browser-tools'
const {chromium} = createRequire(resolve(root, 'package.json'))('playwright')
const origin = process.env.EMA_BROWSER_URL || 'http://127.0.0.1:5196'
const slug = process.argv[2] || 'number-patterns'
assert.ok(['number-patterns', 'addition-subtraction', 'arrays-groups-sharing', 'money'].includes(slug))
const addition = slug === 'addition-subtraction'
const arrays = slug === 'arrays-groups-sharing'
const money = slug === 'money'
const browser = await chromium.launch({executablePath: process.env.EMA_CHROME_PATH})
try {
  for (const width of [390, 1440]) {
    const context = await browser.newContext({viewport:{width,height:900},hasTouch:width===390})
    try {
      async function api(path, method='GET', data, status=200) {
        const response=await context.request.fetch(origin+'/api/v2'+path,
          {method,data,headers:method==='GET'?{}:{Origin:origin}})
        assert.equal(response.status(),status,path)
        return response.json()
      }
      const {subjects}=await api('/grades/2/subjects')
      const course='/courses/'+subjects.find(s=>s.slug==='mathematics').id
      const {units}=await api(course)
      const target=units.findIndex(u=>u.slug===slug)
      assert.equal(target,money?5:arrays?4:addition?3:2)
      const unit=units[target]
      await api('/units/'+unit.id,'GET',undefined,403)
      await api('/units/'+unit.id+'/resources/review-notes-ps','GET',undefined,403)
      for (const previous of units.slice(0,target)) {
        const tests=await api('/units/'+previous.id+'/assessments')
        for (const test of tests.slice(0,2)) {
          const attempt=await api('/assessments/'+test.id+'/attempts','POST',{},201)
          assert.ok(attempt.questions.every(q=>!('answer' in q)&&!('rubric' in q)))
          await api('/attempts/'+attempt.id+'/submit','POST',{responses:{[attempt.questions[0].id]:'1'}})
        }
      }
      assert.equal((await api(course)).units[target].availability,'available')
      const payload=await api('/units/'+unit.id)
      assert.equal(payload.lessons.length,money?2:(arrays||addition)?3:4)
      assert.equal(payload.objectives.length,money?2:(arrays||addition)?3:7)
      assert.equal((await api('/units/'+unit.id+'/assessments')).length,3)
      for (const lang of ['en','ps']) {
        assert.equal(payload.resources.filter(r=>r.kind==='homework'&&r.language===lang).length,7)
        const notes=payload.resources.find(r=>r.kind==='notes'&&r.language===lang)
        assert.equal((await context.request.get(origin+notes.url)).status(),200)
      }
      const page=await context.newPage()
      await page.goto(origin+'/units/'+unit.id+'#activities')
      const game=page.locator(money?'.rupee-purses':arrays?'.array-foundry':addition?'.part-whole-lab':'.stage-two-number-explorer')
      const press=async name=>{
        const button=game.getByRole('button',{name,exact:true})
        if(width===390) await button.tap()
        else await button.press('Space')
      }
      if (money) {
        await press('Add Rs 1')
        await press('Compare purses')
        await game.getByRole('status').getByText(/Add the values/).waitFor()
        await press('Hint')
        await press('Remove Rs 1')
        await press('Reset round')
        for(const set of [[2,2,2,1],[10],[10,2,1,1],[20],[20],[20,20],[50,10,2,2,2,2]]) {
          for(const n of set) await press('Add Rs '+n)
          await press('Compare purses')
          await game.getByRole('status').getByText(/Correct/).waitFor()
          await press('Continue')
        }
      } else if (arrays) {
        await press('Check the groups')
        await game.getByRole('status').getByText(/Check the number of rows/).waitFor()
        await press('Hint')
        await press('Reset round')
        for(const [i, [groups,each]] of [[2,5],[4,2],[1,6],[3,4],[5,2],[4,5],[3,10]].entries()) {
          if(i<3||i>4) for(let j=1;j<groups;j++) await press('Add a group')
          if(i<5) for(let j=1;j<each;j++) await press('One more in each')
          await press('Check the groups')
          await game.getByRole('status').getByText(/Correct/).waitFor()
          await press('Continue')
        }
      } else if (addition) {
        await press('Check the bar')
        await game.getByRole('status').getByText(/Subtract the known part/).waitFor()
        await press('Hint')
        await press('Reset round')
        for(const [i,part] of [8,13,28,23,23,27,42].entries()) {
          if(i===3||i===4) await press('Subtract')
          if(i===5) await press('30')
          if(i===6) await press('50')
          for(let j=0;j<Math.floor(part/10);j++) await press('Add ten')
          for(let j=0;j<part%10;j++) await press('Add one')
          await press('Check the bar')
          await game.getByRole('status').getByText(/Correct/).waitFor()
          await press('Continue')
        }
      } else {
        const number=game.getByLabel('Your number')
        await number.fill('7')
        await press('Check')
        await game.getByRole('status').getByText(/small group/).waitFor()
        await press('Hint')
        await press('Reset round')
        assert.equal(await number.inputValue(),'')
        await number.fill('8')
        await press('Check')
        await game.getByRole('status').getByText('Correct.').waitFor()
        await press('Continue')
        await number.fill('٤٠')
        await press('Check')
        await game.getByRole('status').getByText(/Close estimate/).waitFor()
        assert.equal(await game.locator('.explorer-cluster.checked').count(),6)
        await press('Continue')
        for(let i=0;i<6;i++) await press('Make a pair')
        await press('Odd')
        await press('Check')
        await game.getByRole('status').getByText('Correct.').waitFor()
        await press('Continue')
        for (const answer of [61,36,51,65]) {
          await number.fill(String(answer))
          await press('Check')
          await game.getByRole('status').getByText('Correct.').waitFor()
          await press('Continue')
        }
      }
      await game.getByRole('status').getByText(/all seven rounds/).waitFor()
      await press('Play again')
      await page.getByRole('button',{name:'پښتو',exact:true}).click()
      await game.getByRole('heading',{name:money?'د روپیو کڅوړې':arrays?'د دانو د ډلو لوبه':addition?'د برخو او ټول شمېر لوبه':'شمېرې راوسپړئ'}).waitFor()
      assert.equal(await page.locator('html').getAttribute('dir'),'rtl')
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      console.log(`PASS ${width}px · seven rounds, retry, hint, replay, RTL and progression`)
    } finally {await context.close()}
  }
} finally {await browser.close()}
