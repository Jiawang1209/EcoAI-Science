import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import type {Page} from '@playwright/test'
import {test,expect,在项目里开会话,进坞,type DawnFixture} from './fixtures.js'
const selected='deepseek-flash',other='deepseek-v4-deep'
async function pick(page:Page,model:string){
 await page.locator('main.main .model-trigger').click()
 await page.getByRole('menu',{name:'切换模型',exact:true}).getByRole('menuitem',{name:new RegExp(model)}).click()
}
async function setup(dawn:DawnFixture){
 await 在项目里开会话(dawn.page)
 const owner=await dawn.page.getByRole('tab',{selected:true}).getAttribute('data-session');expect(owner).toBeTruthy()
 await pick(dawn.page,other);await expect(dawn.page.locator('main.main .model-trigger')).toContainText(other)
 await pick(dawn.page,selected);await expect(dawn.page.locator('main.main .model-trigger')).toContainText(selected)
 const file=join(dawn.workspace,'route-input.txt');writeFileSync(file,'preserve original route input\n')
 return{owner:owner!,file,original:readFileSync(file,'utf8')}
}
async function backendModel(page:Page,owner:string,model:string){
 const response=await page.evaluate(({owner,model})=>window.dawn!.invoke('setSessionModel',{sessionId:owner,provider:'deepseek',model}),{owner,model})
 expect(response.ok).toBe(true)
}
async function usageBarrier(page:Page,owner:string){
 const response=await page.evaluate(owner=>window.dawn!.invoke('getContextUsage',{sessionId:owner}),owner)
 expect(response.ok).toBe(true)
 await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
 return response.data as {model?:string;provider?:string}
}
async function send(dawn:DawnFixture){
 const main=dawn.page.locator('main.main'),before=dawn.requests.length
 await main.getByPlaceholder(/输入问题/).fill('Verify the selected model route through the actual request.')
 await main.getByRole('button',{name:'发送',exact:true}).click()
 await expect.poll(()=>dawn.requests.length).toBe(before+1)
 await expect(main.getByText(/假模型已应答/)).toBeVisible()
 return (dawn.requests.at(-1) as {body?:{model?:string}}).body?.model
}

type Audit={providerReads:number;snapshots:{model:string;provider?:string}[];release:()=>void}
test('same-model UI confirmation rejects delayed actual backend model observations',async({dawn},info)=>{
 const {page,app}=dawn,{owner,file,original}=await setup(dawn)
 await app.evaluate(({ipcMain},{owner,other})=>{
  const handlers=(ipcMain as unknown as {_invokeHandlers:Map<string,(...args:unknown[])=>Promise<unknown>>})._invokeHandlers
  const channel='dawn:workbench:invoke',original=handlers.get(channel)
  if(!original)throw Error('Actual workbench IPC handler is missing')
  let armed=true;const waiting:(()=>void)[]=[]
  const state={providerReads:0,snapshots:[] as {model:string;provider?:string}[],release:()=>{armed=false;for(const done of waiting.splice(0))done()}}
  ;(globalThis as unknown as {modelObservationAudit:typeof state}).modelObservationAudit=state
  ipcMain.removeHandler(channel)
  ipcMain.handle(channel,async(...args:unknown[])=>{
   if(args[1]==='getProviders')state.providerReads++
   const response=await original(...args) as {ok?:boolean;data?:{model?:string;provider?:string}}
   if(armed&&args[1]==='getContextUsage'&&(args[2] as {sessionId?:string})?.sessionId===owner&&response.ok&&response.data?.model===other){
    state.snapshots.push({model:response.data.model,...(response.data.provider?{provider:response.data.provider}:{})})
    // Return the exact real response after controlled transport latency; never invent usage or mutate renderer state.
    return new Promise(resolve=>waiting.push(()=>resolve(response)))
   }
   return response
  })
 },{owner,other})
 try{
  await backendModel(page,owner,other)
  await expect(page.locator('main.main .model-trigger')).toContainText(selected)
  await 进坞(page,'概览')
  await expect.poll(()=>app.evaluate(()=>(globalThis as unknown as {modelObservationAudit:Audit}).modelObservationAudit.snapshots.length)).toBeGreaterThan(0)
  await 进坞(page,'文件');await 进坞(page,'概览')
  await expect.poll(()=>app.evaluate(()=>(globalThis as unknown as {modelObservationAudit:Audit}).modelObservationAudit.snapshots.length)).toBeGreaterThanOrEqual(2)
  const reads=await app.evaluate(()=>(globalThis as unknown as {modelObservationAudit:Audit}).modelObservationAudit.providerReads)
  await pick(page,selected)
  // App refreshes providers only after its real selection acknowledgement updates the model cache.
  await expect.poll(()=>app.evaluate(()=>(globalThis as unknown as {modelObservationAudit:Audit}).modelObservationAudit.providerReads)).toBeGreaterThan(reads)
  const confirmed=await usageBarrier(page,owner);expect(confirmed.model).toBe(selected)
  await app.evaluate(()=>(globalThis as unknown as {modelObservationAudit:Audit}).modelObservationAudit.release())
  const backend=await usageBarrier(page,owner),displayAfterLate=await page.locator('main.main .model-trigger').innerText()
  const snapshots=await app.evaluate(()=>(globalThis as unknown as {modelObservationAudit:Audit}).modelObservationAudit.snapshots)
  await page.screenshot({path:info.outputPath('after-delayed-real-observation.png')})
  const requestModel=await send(dawn)
  expect(readFileSync(file,'utf8')).toBe(original)
  writeFileSync(info.outputPath('model-fence.json'),JSON.stringify({owner,conditions:'isolated Electron; exact actual IPC responses delayed; public model confirmation; localhost inference',snapshots,confirmed,backend,displayAfterLate,requestModel,inputPreserved:true},null,2))
  expect(backend.model).toBe(selected);expect(requestModel).toBe(selected);expect(displayAfterLate).toContain(selected);expect(displayAfterLate).not.toContain(other)
 }finally{await app.evaluate(()=>(globalThis as unknown as {modelObservationAudit?:Audit}).modelObservationAudit?.release())}
})

test('a per-conversation context read passively restores the actual runtime model',async({dawn},info)=>{
 const {page}=dawn,{owner,file,original}=await setup(dawn)
 await 进坞(page,'文件') // No global overview loader; exercise the composer context reader itself.
 await backendModel(page,owner,other)
 const backend=await usageBarrier(page,owner);expect(backend.model).toBe(other)
 await expect(page.locator('main.main .model-trigger')).toContainText(selected)
 await page.locator('main.main .ctx-meter-trigger').click()
 await expect(page.getByRole('dialog',{name:'上下文',exact:true})).toBeVisible()
 await usageBarrier(page,owner)
 const displayAfterPassive=await page.locator('main.main .model-trigger').innerText()
 await page.screenshot({path:info.outputPath('passive-runtime-model.png')});await page.keyboard.press('Escape')
 const requestModel=await send(dawn)
 expect(readFileSync(file,'utf8')).toBe(original)
 writeFileSync(info.outputPath('passive-model.json'),JSON.stringify({owner,backend,displayAfterPassive,requestModel,inputPreserved:true,conditions:'real per-conversation usage read; no renderer-store or usage injection'},null,2))
 expect(requestModel).toBe(other);expect(displayAfterPassive).toContain(other)
})
