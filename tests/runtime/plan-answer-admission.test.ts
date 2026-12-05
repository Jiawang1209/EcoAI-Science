import {expect,it,vi} from 'vitest'
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,existsSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import type {AgentSession,SessionManager} from '@earendil-works/pi-coding-agent'
import {NativeRuntime} from '../../src/runtime/native.js'
// @ts-expect-error shared deterministic localhost fixture
import {mockModelsJson,startMockInferenceServer,假方案} from '../../scripts/mock-inference-server.mjs'

async function setup(){
 const root=mkdtempSync(join(tmpdir(),'ecoai-plan-admission-')),empty=join(root,'empty'),modelsPath=join(root,'models.json');mkdirSync(empty)
 const server=await startMockInferenceServer(),models=mockModelsJson(server.url)
 for(const model of models.providers.deepseek.models)model.reasoning=true
 writeFileSync(modelsPath,JSON.stringify(models))
 const permissions=new Map<string,'allow-all'|'ask-risky'|'deny-risky'>()
 const rt=new NativeRuntime({modelsPath,checkpoints:false,provenance:false,skills:{全局目录:empty,自带目录:empty},subagents:{全局目录:empty,自带目录:empty},permissionTier:{取:id=>permissions.get(id),设:(id,value)=>{if(value)permissions.set(id,value);else permissions.delete(id)},全局:()=> 'ask-risky'},credentials:{read:async()=>({type:'api_key',key:'offline-fixture'}),list:async()=>[],modify:async()=>{},delete:async()=>{}}})
 const spec={sessionId:'owner',workspace:root,sessionDir:join(root,'parent'),native:{provider:'deepseek',model:'deepseek-flash'}}
 await rt.start(spec);rt.write('owner','PLAN_ADMISSION_BASELINE');await vi.waitFor(()=>expect(server.requests).toHaveLength(1));await rt.waitForIdle('owner')
 await rt.setConfigOption('owner','dawn.plan','1')
 const parent=(rt as unknown as {sessions:Map<string,{session:AgentSession;sessionManager:SessionManager}>}).sessions.get('owner')!
 const tool=parent.session.getToolDefinition('propose_plan') as unknown as {execute:(id:string,args:unknown)=>Promise<{isError?:boolean}>}
 const proposal=await tool.execute('proposal',假方案)
 expect(proposal.isError).not.toBe(true)
 const input=join(root,'input.txt');writeFileSync(input,'preserve plan input\n')
 return{root,rt,spec,parent,server,permissions,input,close:async()=>{await rt.stop('owner');await rt.stop('other');await server.close();rmSync(root,{recursive:true,force:true});expect(existsSync(root)).toBe(false)}}
}
const image={mimeType:'image/png',data:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j8mYAAAAASUVORK5CYII='}
for(const mode of ['text','image','plan','thinking','permission'] as const)it(`real approval refuses concurrent ${mode} before side effects`,async()=>{
 const x=await setup(),{root,rt,parent,server,permissions,input}=x
 try{
  const configs=rt.configOptions('owner'),file=parent.sessionManager.getSessionFile()!,pi=readFileSync(file,'utf8')
  // Calling the real async transaction establishes its own guard before its first await.
  const approval=rt.answerPlan('owner','proposal','approve')
  let mutation:Promise<unknown>
  try{
   if(mode==='text'){rt.write('owner','FORBIDDEN_PLAN_INTERLEAVE');mutation=Promise.resolve()}
   else if(mode==='image'){rt.writeWithImages('owner','FORBIDDEN_PLAN_IMAGE_INTERLEAVE',[image]);mutation=Promise.resolve()}
   else mutation=rt.setConfigOption('owner',`dawn.${mode}`,mode==='plan'?'':mode==='thinking'?'high':'allow-all')
  }catch(error){mutation=Promise.reject(error)}
  const during=rt.configOptions('owner'),permissionDuring=permissions.get('owner')
  const [approved,result]=await Promise.allSettled([approval,mutation]);await rt.waitForIdle('owner')
  const evidence=process.env.ECOAI_PLAN_ADMISSION_EVIDENCE
  if(evidence){mkdirSync(evidence,{recursive:true});writeFileSync(join(evidence,mode+'.json'),JSON.stringify({mode,approved:approved.status,result:result.status,error:result.status==='rejected'?String(result.reason):null,configsBefore:configs,configsDuring:during,permissionDuring,requests:server.requests.length,piPreserved:readFileSync(file,'utf8')===pi,inputPreserved:readFileSync(input,'utf8')==='preserve plan input\n'},null,2))}
  expect(result.status).toBe('rejected');if(result.status==='rejected')expect(String(result.reason)).toMatch(/正在处理方案/)
  expect(during).toEqual(configs);expect(permissionDuring).toBeUndefined()
  expect(server.requests).toHaveLength(1);expect(readFileSync(file,'utf8')).toBe(pi)
  expect(approved.status).toBe('fulfilled');if(approved.status!=='fulfilled')throw approved.reason
  expect(readFileSync(join(root,approved.value.savedPath!),'utf8')).toContain(假方案.title)
  expect(rt.configOptions('owner')!.find(o=>o.id==='dawn.plan')!.current).toBe('')
  // A real completed transaction releases both entrances.
  await rt.setConfigOption('owner','dawn.thinking','high');rt.write('owner','AFTER_APPROVAL_ALLOWED')
  await vi.waitFor(()=>expect(server.requests).toHaveLength(2));await rt.waitForIdle('owner')
  expect(readFileSync(file,'utf8')).toContain('AFTER_APPROVAL_ALLOWED');expect(readFileSync(input,'utf8')).toBe('preserve plan input\n')
 }finally{await x.close()}
})

it('the plan transaction only fences its own session',async()=>{
 const x=await setup(),{rt,root,spec,server}=x
 try{
  await rt.start({...spec,sessionId:'other',sessionDir:join(root,'other')})
  const approval=rt.answerPlan('owner','proposal','approve')
  rt.write('other','OTHER_SESSION_ALLOWED');await rt.setConfigOption('other','dawn.thinking','high')
  expect(await approval).toHaveProperty('savedPath');await vi.waitFor(()=>expect(server.requests).toHaveLength(2));await rt.waitForIdle('other')
  expect(rt.configOptions('other')!.find(o=>o.id==='dawn.thinking')!.current).toBe('high')
 }finally{await x.close()}
})

it('real approval filesystem failure releases the guard and remains retryable',async()=>{
 const x=await setup(),{rt,root,server}=x
 try{
  mkdirSync(join(root,'analysis'));writeFileSync(join(root,'analysis/plans'),'force real ENOTDIR')
  const approval=rt.answerPlan('owner','proposal','approve')
  const results=await Promise.allSettled([approval,rt.setConfigOption('owner','dawn.thinking','high')])
  expect(results[0]!.status).toBe('rejected');if(results[0]!.status==='rejected')expect(String(results[0]!.reason)).toMatch(/ENOTDIR|EEXIST/)
  expect(results[1]!.status).toBe('rejected');if(results[1]!.status==='rejected')expect(String(results[1]!.reason)).toContain('正在处理方案')
  await rt.setConfigOption('owner','dawn.thinking','high');rmSync(join(root,'analysis/plans'))
  expect(await rt.answerPlan('owner','proposal','approve')).toHaveProperty('savedPath')
  rt.write('owner','AFTER_FAILED_TRANSACTION_ALLOWED');await vi.waitFor(()=>expect(server.requests).toHaveLength(2));await rt.waitForIdle('owner')
 }finally{await x.close()}
})
