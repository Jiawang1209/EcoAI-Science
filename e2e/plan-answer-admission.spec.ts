import {mkdirSync,writeFileSync,readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {test,expect,在项目里开会话} from './fixtures.js'

type Gate={entered:boolean;restore:()=>void}
type Pending={result?:{ok:boolean;data?:unknown;error?:unknown}}
const hash=(file:string)=>createHash('sha256').update(readFileSync(file)).digest('hex')
test.use({dawnOptions:{gitInit:true}})
for(const mode of ['message','config'] as const)test(`public ${mode} is refused during actual plan archive transaction`,async({dawn},info)=>{
 let page=dawn.page,installed=false
 const input=join(dawn.workspace,'plan-input.txt');writeFileSync(input,'preserve plan transaction input\n');const inputHash=hash(input)
 await 在项目里开会话(page)
 const owner=(await page.getByRole('tablist',{name:'同一处的会话'}).getByRole('tab',{selected:true}).getAttribute('data-session'))!
 const enabled=await page.evaluate(sessionId=>window.dawn!.invoke('setSessionConfigOption',{sessionId,configId:'dawn.plan',value:'1'}),owner);expect(enabled.ok).toBe(true)
 await page.locator('main.main').getByRole('textbox').fill('请先提出方案，验证确认期间的并发准入')
 await page.getByRole('button',{name:'发送',exact:true}).click()
 await expect(page.locator('main.main .plan-card').first()).toContainText('等你看')
 await expect(page.locator('main.main').getByRole('button',{name:'停止',exact:true})).toHaveCount(0)
 const current=await page.evaluate(sessionId=>window.dawn!.invoke('getSessionPlan',{sessionId}),owner);expect(current.ok).toBe(true)
 const planId=(current.data as {plan:{planId:string}}).plan.planId,sessionRoot=join(dawn.workspace,'.dawn/sessions',owner),piDir=join(sessionRoot,'pi/sessions')
 const pi=()=>readdirSync(piDir).filter(n=>n.endsWith('.jsonl')).map(n=>readFileSync(join(piDir,n),'utf8')).join('\n')
 const beforePi=pi(),requests=dawn.requests.length
 try{
  // A scoped delay before the original filesystem read, not a replacement result or forged Native guard.
  await dawn.app.evaluate((_,workspace)=>{
   const fs=process.getBuiltinModule('fs/promises') as unknown as {readFile:(...args:unknown[])=>Promise<unknown>},original=fs.readFile
   const path=process.getBuiltinModule('path'),prefix=path.join(workspace,'analysis','plans')+path.sep
   let release!:()=>void;const wait=new Promise<void>(resolve=>{release=resolve})
   const global=globalThis as typeof globalThis&{__ecoaiPlanArchiveGate?:Gate}
   const gate:Gate={entered:false,restore:()=>{fs.readFile=original;process.getBuiltinModule('module').syncBuiltinESMExports();release();delete global.__ecoaiPlanArchiveGate}}
   fs.readFile=async(...args)=>{
    if(typeof args[0]==='string'&&args[0].startsWith(prefix)&&args[0].endsWith('.md')){gate.entered=true;await wait}
    return Reflect.apply(original,fs,args)
   }
   process.getBuiltinModule('module').syncBuiltinESMExports()
   global.__ecoaiPlanArchiveGate=gate
  },dawn.workspace);installed=true
  await page.evaluate(({owner,planId})=>{
   const holder=window as typeof window&{__ecoaiPlanApproval?:Pending};holder.__ecoaiPlanApproval={}
   void window.dawn!.invoke('answerPlan',{sessionId:owner,planId,action:'approve'}).then(result=>{holder.__ecoaiPlanApproval!.result=result})
  },{owner,planId})
  await expect.poll(()=>dawn.app.evaluate(()=>!!(globalThis as typeof globalThis&{__ecoaiPlanArchiveGate?:Gate}).__ecoaiPlanArchiveGate?.entered)).toBe(true)
  const pending=await page.evaluate(()=>(window as typeof window&{__ecoaiPlanApproval?:Pending}).__ecoaiPlanApproval?.result);expect(pending).toBeUndefined()
  const mutation=await page.evaluate(({owner,mode})=>mode==='message'?window.dawn!.invoke('writeToSession',{sessionId:owner,data:'FORBIDDEN_PUBLIC_PLAN_INTERLEAVE',as:'user'}):window.dawn!.invoke('setSessionConfigOption',{sessionId:owner,configId:'dawn.plan',value:''}),{owner,mode})
  const during=await page.evaluate(sessionId=>window.dawn!.invoke('getSessionPlan',{sessionId}),owner)
  const record:Record<string,unknown>={mode,owner,planId,conditions:'actual built Electron/Native/Pi, public IPC, real plan proposal; only owned archive read delayed before original fs operation',mutation,during,newRequests:dawn.requests.length-requests,piPreserved:pi()===beforePi,inputPreserved:hash(input)===inputHash}
  const save=()=>writeFileSync(info.outputPath('plan-admission.json'),JSON.stringify(record,null,2))
  save();await page.screenshot({path:info.outputPath('plan-admission-pending.png')})
  await dawn.app.evaluate(()=>(globalThis as typeof globalThis&{__ecoaiPlanArchiveGate?:Gate}).__ecoaiPlanArchiveGate?.restore());installed=false
  await expect.poll(()=>page.evaluate(()=>(window as typeof window&{__ecoaiPlanApproval?:Pending}).__ecoaiPlanApproval?.result)).toBeTruthy()
  const approved=(await page.evaluate(()=>(window as typeof window&{__ecoaiPlanApproval?:Pending}).__ecoaiPlanApproval!.result))!
  Object.assign(record,{approved});save()
  expect(mutation.ok).toBe(false);expect(JSON.stringify(mutation)).toMatch(/正在处理方案|plan/i)
  expect(during.ok).toBe(true);expect((during.data as {planning:boolean}).planning).toBe(true)
  expect(record.newRequests).toBe(0);expect(record.piPreserved).toBe(true);expect(record.inputPreserved).toBe(true)
  expect(approved.ok).toBe(true)
  const saved=join(dawn.workspace,(approved.data as {savedPath:string}).savedPath),savedHash=hash(saved)
  const changed=await page.evaluate(sessionId=>window.dawn!.invoke('setSessionConfigOption',{sessionId,configId:'dawn.permission',value:'deny-risky'}),owner);expect(changed.ok).toBe(true)
  const sent=await page.evaluate(sessionId=>window.dawn!.invoke('writeToSession',{sessionId,data:'AFTER_PLAN_APPROVAL_ALLOWED',as:'user'}),owner);expect(sent.ok).toBe(true)
  await expect.poll(()=>dawn.requests.length-requests).toBe(1)
  await expect(page.locator('main.main').getByRole('button',{name:'停止',exact:true})).toHaveCount(0)
  expect(pi()).toContain('AFTER_PLAN_APPROVAL_ALLOWED');expect(pi()).not.toContain('FORBIDDEN_PUBLIC_PLAN_INTERLEAVE')
  const beforeRestart=dawn.requests.length
  page=await dawn.重开()
  const sub=await page.evaluate(sessionId=>window.dawn!.invoke('subscribeSession',{sessionId}),owner);expect(sub.ok).toBe(true)
  const restored=await page.evaluate(sessionId=>window.dawn!.invoke('getSessionPlan',{sessionId}),owner);expect(restored.ok).toBe(true)
  expect((restored.data as {planning:boolean}).planning).toBe(false)
  expect(hash(saved)).toBe(savedHash);expect(hash(input)).toBe(inputHash);expect(dawn.requests.length-beforeRestart).toBe(0)
  expect(pi()).toContain('AFTER_PLAN_APPROVAL_ALLOWED');expect(pi()).not.toContain('FORBIDDEN_PUBLIC_PLAN_INTERLEAVE')
  Object.assign(record,{afterRelease:{configAllowed:true,messageAllowed:true,newRequests:1},restart:{realProcessRestart:true,restored,savedPlanPreserved:true,inputPreserved:true,newRequests:0}});save()
  await page.screenshot({path:info.outputPath('plan-admission-restarted.png')})
 }finally{if(installed)await dawn.app.evaluate(()=>(globalThis as typeof globalThis&{__ecoaiPlanArchiveGate?:Gate}).__ecoaiPlanArchiveGate?.restore())}
})
