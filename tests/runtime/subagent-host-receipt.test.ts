import {expect,it,vi} from 'vitest'
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,existsSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {parseSessionEntries,type SessionManager,type AgentSession,type CustomMessageEntry} from '@earendil-works/pi-coding-agent'
import {NativeRuntime} from '../../src/runtime/native.js'
import type {OrchestrationService} from '../../src/orchestration/service.js'
import type {OrchestrationDelivery} from '../../src/orchestration/delivery.js'
import {TaskReceiptSchema} from '../../src/protocol/task-contract.js'
// @ts-expect-error shared deterministic localhost fixture
import {mockModelsJson,startMockInferenceServer} from '../../scripts/mock-inference-server.mjs'

for(const mode of ['accepted','blocked','invalid','legacy-ok','legacy-error'] as const)it(`delivers the exact host receipt into real parent context: ${mode}`,async()=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-parent-receipt-')),sessionDir=join(root,'parent'),modelsPath=join(root,'models.json'),marker=join(root,'child-started')
 const server=await startMockInferenceServer();writeFileSync(modelsPath,JSON.stringify(mockModelsJson(server.url)))
 const empty=join(root,'empty');mkdirSync(empty)
 const childEntry=join(root,'never-child.cjs');writeFileSync(childEntry,`require('node:fs').writeFileSync(${JSON.stringify(marker)},'unexpected');process.exit(1)`)
 writeFileSync(join(root,'input.txt'),'preserve parent input\n')
 const runtime=new NativeRuntime({modelsPath,checkpoints:false,provenance:false,subagentChildEntry:childEntry,
  skills:{全局目录:empty,自带目录:empty},subagents:{全局目录:empty,自带目录:empty},
  credentials:{read:async()=>({type:'api_key',key:'offline-fixture'}),list:async()=>[],modify:async()=>{},delete:async()=>{}}})
 try{
  await runtime.start({sessionId:'parent',workspace:root,sessionDir,native:{provider:'deepseek',model:'deepseek-flash'}})
  runtime.write('parent','BASELINE_PARENT_RECEIPT_MARKER')
  await vi.waitFor(()=>expect(server.requests).toHaveLength(1));await runtime.waitForIdle('parent')
  const parent=(runtime as unknown as {sessions:Map<string,{session:AgentSession;sessionManager:SessionManager}>}).sessions.get('parent')!
  const service=(runtime as unknown as {orchestrations:Map<string,OrchestrationService>}).orchestrations.get('parent')!
  const delivery=(runtime as unknown as {orchestrationControls:Map<string,{delivery:OrchestrationDelivery}>}).orchestrationControls.get('parent')!.delivery
  const child=service.register('subagent',['controlled-outbox','0'],'writer')
  const message=service.store.enqueue(child.id,'fixture-result','saved result notification',true)
  const legacy=mode==='legacy-ok'||mode==='legacy-error'
  const receipt=legacy?undefined:TaskReceiptSchema.parse({version:1,state:mode,summary:`AUTHORITATIVE_HOST_${mode.toUpperCase()}_MARKER`,...(mode==='accepted'?{}:{reason:'HOST_REJECTION_MARKER'}),deliverables:[{stepId:'s',path:'output.txt',state:'observed'}]})
  const output=mode==='legacy-error'?'':'CHILD_SELF_REPORT_MARKER',ok=mode==='accepted'||mode==='legacy-ok'
  service.store.updateMessage(message.id,{status:ok?'completed':'failed',outcome:{ok,output,...(!ok?{error:'CHILD_FAILURE_MARKER'}:{}),...(receipt?{receipt}:{})}})
  // Controlled outcome exercises delivery only; this test does not execute a child.
  const requests=server.requests.length
  expect(await delivery.flush()).toBe(1)
  const matches=(entries:ReturnType<typeof parseSessionEntries>)=>entries.filter((e):e is CustomMessageEntry=>e.type==='custom_message'&&e.customType==='dawn-subagent-result'&&(e.details as {messageId?:string}|undefined)?.messageId===message.id)
  const current=matches(parent.sessionManager.getBranch());expect(current).toHaveLength(1)
  const entry=current[0]!;expect(entry.type).toBe('custom_message')
  if(entry.type!=='custom_message')throw new Error('Expected real Pi custom message')
  const content=entry.content as string
  expect(content).toContain(`[${child.id}]`);expect(content).toContain(output||'CHILD_FAILURE_MARKER')
  const memory=(parent.session.messages as {customType?:string;details?:{messageId?:string};content?:unknown}[]).filter(m=>m.customType==='dawn-subagent-result'&&m.details?.messageId===message.id)
  expect(memory).toHaveLength(1);expect(memory[0]!.content).toBe(content)
  const file=parent.sessionManager.getSessionFile()!,bytes=readFileSync(file,'utf8')
  const persisted=matches(parseSessionEntries(bytes));expect(persisted).toHaveLength(1)
  expect(persisted[0]!.id).toBe(entry.id);expect(persisted[0]!).toMatchObject({content,details:{messageId:message.id,childId:child.id}})
  expect(service.store.message(message.id)?.deliveredAt).toBeDefined()
  expect(await delivery.flush()).toBe(0);expect(readFileSync(file,'utf8')).toBe(bytes)
  expect(server.requests).toHaveLength(requests);expect(existsSync(marker)).toBe(false)
  expect(readFileSync(join(root,'input.txt'),'utf8')).toBe('preserve parent input\n')
  if(receipt){
   expect(content).toContain('宿主契约回执：')
   expect(JSON.parse(content.split('宿主契约回执：')[1]!.split('\n')[0]!)).toEqual(receipt)
  }else expect(content).not.toContain('宿主契约回执：')
 }finally{await runtime.stop('parent');await server.close();rmSync(root,{recursive:true,force:true})}
})
