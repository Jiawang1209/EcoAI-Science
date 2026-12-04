import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {test,expect,在项目里开会话,进坞,进设置} from './fixtures.js'
import type {RunBudget} from '../src/protocol/run-budget.js'

test.use({dawnOptions:{gitInit:true}})
test('review reservation remains compact and saves through real budget UI and restart',async({dawn},info)=>{
 let page=dawn.page
 const input=join(dawn.workspace,'review-control-input.txt');writeFileSync(input,'preserve review control input\n')
 await 在项目里开会话(page);await 进坞(page,'团队')
 const owner=await page.getByRole('tablist',{name:'同一处的会话'}).getByRole('tab',{selected:true}).getAttribute('data-session');expect(owner).toBeTruthy()
 const overview=()=>page.locator('.run-overview'),budget=()=>overview().locator('.run-budget')
 const checkbox=()=>budget().getByRole('checkbox',{name:/^(为科研周期保留独立审阅执行轮次|Reserve independent review runs for science cycles)$/})
 const settle=()=>page.locator('.body').evaluate(async el=>{
  await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
  await Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{})))
 })
 async function openBudget(){
  await expect(overview()).toBeVisible()
  if(!await budget().isVisible())await overview().getByText(/^(查看额度|View allowance)$/).click()
  if(await budget().locator('details').getAttribute('open')===null)await budget().getByText(/^(调整预算限制|Edit budget limits)$/).click()
  await expect(checkbox()).toBeVisible()
 }
 async function width(w:number){
  await settle()
  const sash=page.getByRole('separator',{name:'调整面板宽度',exact:true})
  const current=Number(await sash.getAttribute('aria-valuenow'))
  expect(w).toBeGreaterThanOrEqual(Number(await sash.getAttribute('aria-valuemin')))
  expect(w).toBeLessThanOrEqual(Number(await sash.getAttribute('aria-valuemax')))
  if(current!==w){
   const box=(await sash.boundingBox())!
   await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down()
   await expect(sash).toHaveClass(/dragging/)
   await page.mouse.move(box.x+box.width/2+current-w,box.y+box.height/2,{steps:8});await page.mouse.up()
   await expect(sash).toHaveAttribute('aria-valuenow',String(w))
  }
  await settle()
 }
 const snapshots:unknown[]=[]
 const measure=async(stage:string)=>{
  await checkbox().scrollIntoViewIfNeeded()
  const value=await checkbox().evaluate(el=>{
   const label=el.closest('label')!,walker=document.createTreeWalker(label,NodeFilter.SHOW_TEXT)
   let text:Node|null;do{text=walker.nextNode()}while(text&&!text.textContent?.trim())
   if(!text)throw Error('Missing public checkbox label')
   const range=document.createRange();range.selectNodeContents(text)
   return{box:el.getBoundingClientRect().toJSON(),text:range.getClientRects()[0]!.toJSON(),label:label.getBoundingClientRect().toJSON(),checked:(el as HTMLInputElement).checked}
  })
  snapshots.push({stage,...value});return value
 }
 const readBudget=()=>page.evaluate(async owner=>{
  const response=await window.dawn!.invoke('getRunOverview',{sessionId:owner})
  if(!response.ok)throw Error('Actual overview read failed')
  return(response.data as {budget:RunBudget}).budget
 },owner!)
 await openBudget();await width(380);await measure('wide-light-zh')
 await budget().getByLabel('累计执行轮次上限',{exact:true}).fill('3')
 const label=checkbox().locator('..')
 await label.click();await expect(checkbox()).toBeChecked()
 await checkbox().press('Space');await expect(checkbox()).not.toBeChecked()
 await checkbox().press('Space');await expect(checkbox()).toBeChecked()
 await budget().getByRole('button',{name:'委派限额生效',exact:true}).click()
 await expect(budget()).toContainText('当前限制：轮次 3')
 const saved=await readBudget();expect(saved.limits).toMatchObject({maxRuns:3,reserveReviewRuns:true});expect(saved.consumedRuns).toBe(0)
 await width(280);await measure('narrow-light-zh')
 page=await dawn.重开();await page.locator('.proj-session-list .sess-item .row').first().click();await 进坞(page,'团队')
 await openBudget();await expect(checkbox()).toBeChecked()
 const restored=await readBudget();expect(restored.limits).toEqual(saved.limits);expect(restored.consumedRuns).toBe(0)
 await 进设置(page,'外观');await page.getByRole('radio',{name:'暗色',exact:true}).click();await page.getByRole('radio',{name:'English',exact:true}).click()
 await page.getByRole('button',{name:'Back',exact:true}).click();await openBudget()
 await measure('restored-dark-en')
 await page.mouse.move(0,0);await checkbox().locator('..').screenshot({path:info.outputPath('review-checkbox-dark-en.png')})
 expect(readFileSync(input,'utf8')).toBe('preserve review control input\n');expect(dawn.requests).toHaveLength(0)
 writeFileSync(info.outputPath('review-checkbox.json'),JSON.stringify({snapshots,saved,restored,filesPreserved:true,modelRequests:dawn.requests.length},null,2))
 for(const sample of snapshots as {stage:string;box:{width:number;height:number;right:number;top:number;bottom:number};text:{left:number;top:number;bottom:number}}[]){
  expect(sample.box.width,sample.stage).toBeGreaterThanOrEqual(12)
  expect(sample.box.height,sample.stage).toBeGreaterThanOrEqual(12)
  expect(sample.box.width,sample.stage).toBeLessThanOrEqual(20)
  expect(sample.box.height,sample.stage).toBeLessThanOrEqual(20)
  expect(sample.text.left,sample.stage).toBeGreaterThan(sample.box.right)
  expect(sample.text.top,sample.stage).toBeLessThan(sample.box.bottom)
  expect(sample.text.bottom,sample.stage).toBeGreaterThan(sample.box.top)
 }
})
