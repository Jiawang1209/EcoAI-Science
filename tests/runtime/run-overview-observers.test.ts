import {expect,it} from 'vitest'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import type {CredentialStore} from '@earendil-works/pi-ai'
import {NativeRuntime} from '../../src/runtime/native.js'
import type {OrchestrationService} from '../../src/orchestration/service.js'
import type {AgentEvent} from '../../src/runtime/types.js'

const credentials:CredentialStore={read:async()=>({type:'api_key',key:'sk-offline'}),list:async()=>[],modify:async()=>undefined,delete:async()=>{}}
async function fixture(work:(runtime:NativeRuntime,service:OrchestrationService,off:Array<()=>void>)=>void){
 const root=mkdtempSync(join(tmpdir(),'ecoai-read-observers-')),runtime=new NativeRuntime({credentials,subagentChildEntry:'/unused-child.js'}),off:Array<()=>void>=[]
 try{
  await runtime.start({sessionId:'owner',workspace:root,sessionDir:join(root,'session'),native:{provider:'deepseek',model:'deepseek-flash'}})
  const service=(runtime as unknown as {orchestrations:Map<string,OrchestrationService>}).orchestrations.get('owner')!
  work(runtime,service,off)
 }finally{for(const detach of off)detach();await runtime.stop('owner');rmSync(root,{recursive:true,force:true})}
}

it('replays the current live observation to each newly attached sink without replaying it to existing sinks',async()=>{
 await fixture((runtime,service,off)=>{
  const first:AgentEvent[]=[],second:AgentEvent[]=[],sink=(event:AgentEvent)=>first.push(event)
  off.push(runtime.attach('owner',sink))
  expect(first).toEqual([{kind:'run_overview_changed',sessionId:'owner',...service.observation}])
  off.push(runtime.attach('owner',event=>second.push(event)))
  expect(second).toEqual(first);expect(first).toHaveLength(1)
  off.push(runtime.attach('owner',sink));expect(first).toHaveLength(1)
 })
})

it('a throwing readonly sink cannot prevent the next sink receiving live invalidations or break attachment',async()=>{
 await fixture((runtime,service,off)=>{
  expect(()=>off.push(runtime.attach('owner',event=>{if(event.kind==='run_overview_changed')throw new Error('broken readonly view')}))).not.toThrow()
  const received:AgentEvent[]=[];off.push(runtime.attach('owner',event=>received.push(event)));received.length=0
  service.register('subagent',['call','0'],'scout')
  expect(received).toContainEqual({kind:'run_overview_changed',sessionId:'owner',...service.observation})
 })
})
