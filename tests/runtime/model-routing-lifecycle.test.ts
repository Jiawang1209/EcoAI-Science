import {afterEach,expect,it,vi} from 'vitest'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {NativeRuntime} from '../../src/runtime/native.js'
import {sharedTaskOutputLocks,outputLockScope} from '../../src/bot/output-locks.js'
const roots:string[]=[]
afterEach(()=>{for(const root of roots.splice(0))rmSync(root,{recursive:true,force:true})})
async function fixture(settingsText?:string){
 const root=mkdtempSync(join(tmpdir(),'ecoai-route-audit-'));roots.push(root)
 const initial={provider:'audit-kimi',model:'kimi-fixture'},selected={provider:'audit-deepseek',model:'deepseek-fixture'},modelsPath=join(root,'models.json'),entry=join(root,'child.cjs'),captured=join(root,'child-routes.jsonl')
 writeFileSync(modelsPath,JSON.stringify({providers:Object.fromEntries([initial,selected].map(r=>[r.provider,{baseUrl:'http://127.0.0.1:9/v1',api:'openai-completions',apiKey:'fixture-only',models:[{id:r.model,name:r.model,input:['text'],reasoning:false,contextWindow:8192,maxTokens:512,cost:{input:0,output:0,cacheRead:0,cacheWrite:0}}]}]))}))
 mkdirSync(join(root,'.dawn/agents'),{recursive:true});writeFileSync(join(root,'.dawn/agents/router.md'),'---\nname: router\ndescription: route fixture\ntools: read\n---\nReturn the route only.')
 writeFileSync(entry,`require('node:readline').createInterface({input:process.stdin}).once('line',line=>{const s=JSON.parse(line);require('node:fs').appendFileSync(${JSON.stringify(captured)},JSON.stringify({provider:s.provider,model:s.model})+'\\n');process.stdout.write(JSON.stringify({type:'done',ok:true,output:'route captured'})+'\\n',()=>process.exit(0))})`)
 const runtimeOptions: ConstructorParameters<typeof NativeRuntime>[0] = {modelsPath,subagentChildEntry:entry,subagents:{自带目录:join(root,'empty')},credentials:{read:async id=>[initial.provider,selected.provider].includes(id)?{type:'api_key',key:'fixture-only'}:undefined,list:async()=>[initial,selected].map(r=>({providerId:r.provider,type:'api_key' as const})),modify:async()=>undefined,delete:async()=>{}}}
 const rt=new NativeRuntime(runtimeOptions)
 const spec={sessionId:'owner',workspace:root,sessionDir:join(root,'session'),native:initial}
 if(settingsText!==undefined){mkdirSync(join(spec.sessionDir,'pi'),{recursive:true});writeFileSync(join(spec.sessionDir,'pi/settings.json'),settingsText)}
 await rt.start(spec)
 return{root,rt,spec,initial,selected,captured,runtimeOptions,tool:(name:string)=>(rt as any).sessions.get('owner').session.getToolDefinition(name)}
}
it.each([false,true])('keeps the explicitly selected provider across restart (history=%s)',async history=>{
 const{rt,spec,selected}=await fixture()
 try{
  await rt.setModel('owner',selected.provider,selected.model)
  const state=(rt as any).sessions.get('owner')
  if(history)state.sessionManager.appendMessage({role:'assistant',content:[{type:'text',text:'fixture response'}],api:'openai-completions',provider:selected.provider,model:selected.model,usage:{input:0,output:0,cacheRead:0,cacheWrite:0,totalTokens:0,cost:{input:0,output:0,cacheRead:0,cacheWrite:0,total:0}},stopReason:'stop',timestamp:Date.now()})
  await state.session.settingsManager?.flush?.()
  await rt.stop('owner');await rt.start({...spec,resume:true})
  expect(rt.currentModel('owner')).toEqual(selected)
 }finally{await rt.stop('owner')}
})
it('a new ordinary subagent inherits the current provider rather than startup configuration',async()=>{
 const{rt,selected,captured,tool}=await fixture()
 try{
  await rt.setModel('owner',selected.provider,selected.model)
  await tool('subagent').execute('new-child',{agent:'router',task:'capture current route'})
  expect(JSON.parse(readFileSync(captured,'utf8').trim())).toEqual(selected)
 }finally{await rt.stop('owner')}
})
it('an admitted subagent keeps its route while waiting for another writer and the parent switches again',async()=>{
 const{root,rt,selected,initial,captured,tool}=await fixture(),controller=new AbortController()
 let release=()=>{},pending:Promise<unknown>|undefined
 try{
  writeFileSync(join(root,'input.csv'),'x\n1\n');await rt.setModel('owner',selected.provider,selected.model)
  release=await sharedTaskOutputLocks.acquire(outputLockScope(root),undefined,controller.signal)
  pending=tool('subagent').execute('queued-child',{agent:'router',task:'capture admitted route',contract:{inputs:['input.csv'],outputs:[],access:'read-only',resultType:'data-summary'}},controller.signal)
  await vi.waitFor(()=>expect(rt.runOverview('owner')?.runs.some((r:any)=>r.activity?.stage==='lock-wait')).toBe(true))
  expect(existsSync(captured)).toBe(false);await rt.setModel('owner',initial.provider,initial.model);release();release=()=>{};await pending
  expect(JSON.parse(readFileSync(captured,'utf8').trim())).toEqual(selected)
 }finally{controller.abort();release();await pending;await rt.stop('owner')}
})
it('model selection stays local to its session and survives a fresh runtime instance',async()=>{
 const{root,rt,spec,initial,selected}=await fixture()
 const other={...spec,sessionId:'other',sessionDir:join(root,'other')}
 try{
  await rt.start(other);await rt.setModel('owner',selected.provider,selected.model)
  expect(rt.currentModel('other')).toEqual(initial)
  await rt.stop('owner');await rt.start({...spec,resume:true})
  expect(rt.currentModel('owner')).toEqual(selected)
  expect(rt.currentModel('other')).toEqual(initial)
 }finally{await rt.stop('owner');await rt.stop('other')}
})
it.each([undefined,{provider:'audit-kimi',model:'kimi-fixture'}])('new team work uses the selected route while explicit member models stay pinned (%j)',async pinned=>{
 const{rt,selected,captured,tool}=await fixture()
 try{
  await rt.setModel('owner',selected.provider,selected.model)
  const created=await tool('team_create').execute('team',{name:'route-team',goal:'capture route',members:[{name:'worker',agent:'router',...(pinned?{model:`${pinned.provider}/${pinned.model}`}:{})}],tasks:[{subject:'capture route',assignee:'worker'}]})
  expect(created.isError,created.content[0]?.text).not.toBe(true)
  await vi.waitFor(()=>expect(existsSync(captured)).toBe(true))
  expect(JSON.parse(readFileSync(captured,'utf8').trim())).toEqual(pinned??selected)
 }finally{await rt.stop('owner')}
})
it.each(['replace','abort'])('a late model lookup cannot update a cancelled owner or its saved route (%s)',async mode=>{
 const{rt,spec,initial,selected}=await fixture(),internal=rt as any
 const model=await internal.resolveModel(selected.provider,selected.model)
 let finish!:(value:unknown)=>void
 const spy=vi.spyOn(internal,'resolveModel').mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve}))
 const changing=rt.setModel('owner',selected.provider,selected.model).then(()=>undefined,error=>error)
 try{
  if(mode==='replace'){await rt.stop('owner');await rt.start({...spec,resume:true})}
  else await rt.abort('owner')
  finish(model)
  expect(await changing).toBeInstanceOf(Error)
  expect(rt.currentModel('owner')).toEqual(initial)
  await rt.stop('owner');await rt.start({...spec,resume:true})
  expect(rt.currentModel('owner')).toEqual(initial)
 }finally{spy.mockRestore();finish?.(model);await changing;await rt.stop('owner')}
})

it('a distinct Native runtime restores a selection made before any assistant response',async()=>{
 const {rt,spec,selected,runtimeOptions}=await fixture(),renewed=new NativeRuntime(runtimeOptions)
 try{
  await rt.setModel('owner',selected.provider,selected.model);await rt.stop('owner')
  await renewed.start({...spec,resume:true})
  expect(renewed.currentModel('owner')).toEqual(selected)
 }finally{await rt.stop('owner');await renewed.stop('owner')}
})

it.each(['auth','flush'] as const)('stop drains an admitted SDK %s before reopening the same owner',async phase=>{
 const {rt,spec,initial,selected}=await fixture(),session=(rt as any).sessions.get('owner').session
 const gate=Promise.withResolvers<void>();let entered=false
 const target=phase==='auth'?session._modelRuntime:session.settingsManager,key=phase==='auth'?'checkAuth':'flush'
 const original=target[key].bind(target)
 const spy=vi.spyOn(target,key).mockImplementationOnce(async(...args:unknown[])=>{entered=true;await gate.promise;return original(...args)})
 const changing=rt.setModel('owner',selected.provider,selected.model).then(()=>undefined,error=>error)
 let stopping:Promise<void>|undefined
 try{
  await vi.waitFor(()=>expect(entered).toBe(true),{timeout:1000})
  expect(rt.currentModel('owner')).toEqual(phase==='auth'?initial:selected)
  expect(()=>rt.write('owner','must not start a request')).toThrow(/模型/)
  expect(()=>rt.compact('owner')).toThrow(/模型/)
  await expect(rt.setConfigOption('owner','dawn.plan','1')).rejects.toThrow(/模型/)
  await expect(rt.setModel('owner',initial.provider,initial.model)).rejects.toThrow(/模型/)
  stopping=rt.stop('owner');let stopped=false;void stopping.then(()=>{stopped=true})
  await expect(rt.start({...spec,resume:true})).rejects.toThrow(/停止/)
  await new Promise(resolve=>setTimeout(resolve,25));expect(stopped).toBe(false)
  gate.resolve();expect(await changing).toBeInstanceOf(Error);await stopping;await rt.start({...spec,resume:true})
  expect(rt.currentModel('owner')).toEqual(selected)
 }finally{gate.resolve();await changing;await stopping;spy.mockRestore();await rt.stop('owner')}
})
it('reports the active SDK route but rejects durable success when the real settings write fails',async()=>{
 const {rt,spec,selected}=await fixture(),session=(rt as any).sessions.get('owner').session,events:any[]=[]
 try{
  await session.settingsManager.flush()
  const settings=join(spec.sessionDir,'pi/settings.json');rmSync(settings,{force:true});mkdirSync(settings)
  rt.attach('owner',event=>events.push(event))
  await expect(rt.setModel('owner',selected.provider,selected.model)).rejects.toThrow(/保存/)
  expect(rt.currentModel('owner')).toEqual(selected)
  expect(events.some(e=>e.kind==='model'&&e.provider===selected.provider&&e.model===selected.model)).toBe(true)
  expect(events.some(e=>e.kind==='notice'&&e.failed&&/保存/.test(e.text))).toBe(true)
 }finally{await rt.stop('owner')}
})
it('rejects a resolved lookup if a plan acquired the context in the meantime',async()=>{
 const {rt,selected,initial}=await fixture(),internal=rt as any,model=await internal.resolveModel(selected.provider,selected.model)
 const gate=Promise.withResolvers<unknown>(),spy=vi.spyOn(internal,'resolveModel').mockImplementationOnce(()=>gate.promise)
 const changing=rt.setModel('owner',selected.provider,selected.model).then(()=>undefined,error=>error)
 try{
  internal.方案答中.add('owner');gate.resolve(model)
  expect(await changing).toBeInstanceOf(Error);expect(rt.currentModel('owner')).toEqual(initial)
 }finally{gate.resolve(model);internal.方案答中.delete('owner');await changing;spy.mockRestore();await rt.stop('owner')}
})

it('abort drains an admitted SDK selection without rolling back the active preference',async()=>{
 const {rt,spec,selected}=await fixture(),session=(rt as any).sessions.get('owner').session
 const gate=Promise.withResolvers<void>();let entered=false
 const original=session._modelRuntime.checkAuth.bind(session._modelRuntime)
 const spy=vi.spyOn(session._modelRuntime,'checkAuth').mockImplementationOnce(async(...args:unknown[])=>{entered=true;await gate.promise;return original(...args)})
 const changing=rt.setModel('owner',selected.provider,selected.model)
 let aborting:Promise<void>|undefined
 try{
  await vi.waitFor(()=>expect(entered).toBe(true));aborting=rt.abort('owner')
  let ended=false;void aborting.then(()=>{ended=true});await new Promise(resolve=>setTimeout(resolve,25));expect(ended).toBe(false)
  expect(()=>rt.write('owner','must wait')).toThrow(/模型/)
  gate.resolve();await changing;await aborting;expect(rt.currentModel('owner')).toEqual(selected)
  await rt.stop('owner');await rt.start({...spec,resume:true});expect(rt.currentModel('owner')).toEqual(selected)
 }finally{gate.resolve();await changing;await aborting;spy.mockRestore();await rt.stop('owner')}
})

it('never acknowledges durable success on repeated retries with corrupt session settings',async()=>{
 const {rt,spec,selected}=await fixture('{corrupt')
 try{
  for(let attempt=0;attempt<2;attempt++){
   await expect(rt.setModel('owner',selected.provider,selected.model)).rejects.toThrow(/保存/)
   expect(rt.currentModel('owner')).toEqual(selected)
   expect(readFileSync(join(spec.sessionDir,'pi/settings.json'),'utf8')).toBe('{corrupt')
  }
 }finally{await rt.stop('owner')}
})
