import {expect,it} from 'vitest'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {prepareSubagentTask,type SubagentToolOptions} from '../../src/subagent/tool.js'
import {SubagentExecutor} from '../../src/subagent/executor.js'
import {OrchestrationStore} from '../../src/orchestration/store.js'
import {OrchestrationService} from '../../src/orchestration/service.js'
const usage={input:12,output:8,cacheRead:0,cacheWrite:0}
const observation={elapsedMs:1,submissionAttempts:0,invalidSubmissions:0,usage}
function fixture(){
 const root=mkdtempSync(join(tmpdir(),'ecoai-legacy-usage-')),run=join(root,'subagents/call/0'),store=new OrchestrationStore(root,'owner'),service=new OrchestrationService(store)
 const options:SubagentToolOptions={sessionId:'owner',projectRoot:root,taskStore:store,context:{cwd:root,provider:'p',model:'m',agentDirOf:()=>run},emit:()=>{},childOf:()=>({command:process.execPath,args:['-e',`console.log(${JSON.stringify(JSON.stringify({type:'done',ok:true,output:'done',observation}))})`]})}
 const meta=(status:'running'|'ok')=>{mkdirSync(run,{recursive:true});writeFileSync(join(run,'meta.json'),JSON.stringify({agent:'reader',task:'old task',status,startedAt:1}))}
 return{root,store,service,options,meta,close:async()=>{try{await service.close()}finally{rmSync(root,{recursive:true,force:true})}}}
}
it('marks terminal legacy metadata without inventing historical epochs or token values',async()=>{
 const f=fixture()
 try{
  f.meta('ok');prepareSubagentTask(f.options,'call',0,{agent:'reader',task:'continue'},['read'])
  const child=f.store.list()[0]!,totals=child.usageTotals
  expect(totals).toEqual({source:'host-epoch-deltas',coverageVersion:2,settledEpochs:0,unknownEpochs:0,legacyHistory:true,partial:['input','output','cacheRead','cacheWrite']})
  expect(new OrchestrationStore(f.root,'owner').get(child.id)?.usageTotals).toEqual(totals)
  expect(f.store.budget()).toMatchObject({consumedRuns:0,knownTokens:0,unknownRuns:0,legacyRuns:0})
 }finally{await f.close()}
})
it.each(['fresh','running'] as const)('does not label a new running record without a transcript as legacy: %s',async mode=>{
 const f=fixture()
 try{
  if(mode==='running')f.meta('running')
  prepareSubagentTask(f.options,'call',0,{agent:'reader',task:'new task'},['read'])
  prepareSubagentTask(f.options,'call',0,{agent:'reader',task:'same admission'},['read'])
  expect(f.store.list()[0]?.usageTotals).toEqual({source:'host-epoch-deltas',coverageVersion:2,settledEpochs:0,unknownEpochs:0,partial:[]})
 }finally{await f.close()}
})
it('preserves already tracked history when metadata still describes the original result',async()=>{
 const f=fixture()
 try{
  const child=f.store.register('subagent',['call','0'],'reader'),epoch=f.store.beginRun(child.id)
  f.store.settleRun(child.id,epoch,{ok:true,output:'done',observation},false);f.meta('ok')
  const before=f.store.get(child.id)?.usageTotals
  prepareSubagentTask(f.options,'call',0,{agent:'reader',task:'next'},['read'])
  expect(f.store.get(child.id)?.usageTotals).toEqual(before);expect(before).not.toHaveProperty('legacyHistory')
  expect(f.store.budget()).toMatchObject({consumedRuns:1,knownTokens:20,unknownRuns:0})
 }finally{await f.close()}
})
it('direct executor resume marks unknown earlier history and charges only the actual new delta',async()=>{
 const f=fixture()
 try{
  const executor=new SubagentExecutor({context:f.options.context,childOf:f.options.childOf,orchestration:{service:f.service,addressOf:()=>['call','0']}})
  const result=await executor.续问(0,'reader','continue',[{name:'reader',description:'read',systemPrompt:'read',tools:['read'],filePath:'private.md'}])
  expect(result).toMatchObject({ok:true,observation})
  const child=f.store.list()[0]!,totals=child.usageTotals
  expect(totals).toEqual({source:'host-epoch-deltas',coverageVersion:2,...usage,settledEpochs:1,unknownEpochs:0,lastSettledEpoch:1,legacyHistory:true,partial:['input','output','cacheRead','cacheWrite']})
  expect(new OrchestrationStore(f.root,'owner').get(child.id)?.usageTotals).toEqual(totals)
  expect(f.store.budget()).toMatchObject({consumedRuns:1,knownTokens:20,unknownRuns:0,legacyRuns:0})
 }finally{await f.close()}
})
