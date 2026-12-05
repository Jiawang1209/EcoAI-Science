import {expect,it,vi} from 'vitest'
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,existsSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {NativeRuntime} from '../../src/runtime/native.js'
import {建团队,加成员,加任务,写团队,memberGeneration,团队目录} from '../../src/team/state.js'
import {OrchestrationStore} from '../../src/orchestration/store.js'
import {publicRunOverview,readRunOverview} from '../../src/orchestration/run-overview.js'
import {USAGE_FIELDS} from '../../src/protocol/agent-usage-totals.js'
import {settledUsage} from '../../src/ui/agent-observation.js'
import type {团队调度器} from '../../src/team/scheduler.js'
// @ts-expect-error deterministic private localhost inference fixture
import {mockModelsJson,startMockInferenceServer} from '../../scripts/mock-inference-server.mjs'

for(const mode of ['old-team','old-bot','fresh','tracked'] as const)it(`real Native restores historical usage coverage: ${mode}`,async()=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-restored-usage-')),sessionDir=join(root,'parent'),empty=join(root,'empty'),modelsPath=join(root,'models.json')
 mkdirSync(empty);const server=await startMockInferenceServer();writeFileSync(modelsPath,JSON.stringify(mockModelsJson(server.url)))
 const marker=join(root,'child-started'),input=join(root,'input.txt');writeFileSync(input,'preserve restored usage input\n')
 const entry=join(root,'child.cjs')
 writeFileSync(entry,`require('readline').createInterface({input:process.stdin}).once('line',()=>{require('fs').writeFileSync(${JSON.stringify(marker)},'actual NDJSON child');process.stdout.write(JSON.stringify({type:'done',ok:true,output:'observed new epoch',observation:{elapsedMs:1,submissionAttempts:0,invalidSubmissions:0,usage:{input:10,output:2,cacheRead:1,cacheWrite:4}}})+'\\n',()=>process.exit(0))})`)
 writeFileSync(join(empty,'reader.md'),'---\nname: reader\ndescription: restored usage fixture\n---\nRead fixture.\n')
 const runtime=new NativeRuntime({modelsPath,checkpoints:false,provenance:false,subagentChildEntry:entry,skills:{全局目录:empty,自带目录:empty},subagents:{全局目录:empty,自带目录:empty},credentials:{read:async()=>({type:'api_key',key:'offline-fixture'}),list:async()=>[],modify:async()=>{},delete:async()=>{}}})
 const spec={sessionId:'parent',workspace:root,sessionDir,native:{provider:'deepseek',model:'deepseek-flash'}}
 try{
  await runtime.start(spec);runtime.write('parent','RESTORED_USAGE_BASELINE');await vi.waitFor(()=>expect(server.requests).toHaveLength(1));await runtime.waitForIdle('parent');await runtime.stop('parent')
  const team=建团队({id:'old-team',name:'restored usage',goal:'software coverage only',captainSessionId:'parent'})
  const member=加成员(team,{name:'reader',agent:'reader',...(mode==='old-bot'?{botId:'fixture-bot',botScopeKey:'fixture-scope'}:{})});member.turns=mode==='fresh'?0:3
  const dir=团队目录(sessionDir,team.id);写团队(dir,team);writeFileSync(join(sessionDir,'teams/current'),team.id)
  const source=readFileSync(join(dir,'team.json'),'utf8')
  let tracked:unknown
  if(mode==='tracked'){
   const store=new OrchestrationStore(sessionDir,'parent'),child=store.register('team',[team.id,member.name,memberGeneration(member)],member.agent),epoch=store.beginRun(child.id)
   store.settleRun(child.id,epoch,{ok:true,output:'prior observed epoch',observation:{elapsedMs:1,submissionAttempts:0,invalidSubmissions:0,usage:{input:5,output:2,cacheRead:0,cacheWrite:3}}},false)
   store.update(child.id,{state:'idle'});tracked=store.get(child.id)!.usageTotals
  }
  await runtime.start({...spec,resume:true})
  const overview=()=>publicRunOverview(runtime.runOverview('parent')!)
  const run=overview().runs[0]!,legacy=mode==='old-team'||mode==='old-bot'
  expect(overview().source).toBe('live');expect(run.kind).toBe(mode==='old-bot'?'bot':'team');expect(run.epoch).toBe(mode==='tracked'?1:0)
  const beforeBudget=overview().budget,record={mode,publicRun:run,budget:beforeBudget,requests:server.requests.length}
  const evidence=process.env.ECOAI_RESTORED_USAGE_EVIDENCE;if(evidence){mkdirSync(evidence,{recursive:true});writeFileSync(join(evidence,mode+'.json'),JSON.stringify(record,null,2))}
  if(mode==='tracked')expect(run.usageTotals).toEqual(tracked)
  else expect(run.usageTotals).toEqual({source:'host-epoch-deltas',coverageVersion:2,settledEpochs:0,unknownEpochs:0,partial:legacy?[...USAGE_FIELDS]:[],...(legacy?{legacyHistory:true}:{})})
  expect(settledUsage(run).legacy).toBe(legacy)
  expect(existsSync(marker)).toBe(false);expect(readFileSync(join(dir,'team.json'),'utf8')).toBe(source)
  await runtime.stop('parent')
  expect(publicRunOverview(readRunOverview(sessionDir,'parent')).runs[0]!.usageTotals).toEqual(run.usageTotals)
  await runtime.start({...spec,resume:true})
  expect(overview().runs[0]!.usageTotals).toEqual(run.usageTotals)
  const {elapsedMs:_elapsedBefore,...stableBudgetBefore}=beforeBudget!,{elapsedMs:_elapsedAfter,...stableBudgetAfter}=overview().budget!
  expect(stableBudgetAfter).toEqual(stableBudgetBefore)
  expect(server.requests).toHaveLength(1);expect(readFileSync(join(dir,'team.json'),'utf8')).toBe(source)
  if(mode==='old-team'){
   const control=(runtime as unknown as {botTeams:Map<string,{scheduler:团队调度器}>}).botTeams.get('parent')!
   control.scheduler.改(team.id,t=>{加任务(t,{id:'new-task',subject:'observe one new epoch',assignee:'reader'})})
   await control.scheduler.踢一下(team.id)
   await vi.waitFor(()=>expect(control.scheduler.读(team.id).tasks[0]!.status).toBe('completed'),{timeout:5000})
   const next=overview().runs[0]!
   expect(readFileSync(marker,'utf8')).toBe('actual NDJSON child')
   expect(next.usageTotals).toMatchObject({coverageVersion:2,legacyHistory:true,partial:[...USAGE_FIELDS],input:10,output:2,cacheRead:1,cacheWrite:4,settledEpochs:1,unknownEpochs:0})
   expect(settledUsage(next).value).toMatch(/^(至少|At least) 12 tokens$/)
   expect(overview().budget).toMatchObject({consumedRuns:1,knownTokens:17,unknownRuns:0})
   await runtime.stop('parent');await runtime.start({...spec,resume:true})
   expect(overview().runs[0]!.usageTotals).toEqual(next.usageTotals);expect(server.requests).toHaveLength(1)
  }
  expect(readFileSync(input,'utf8')).toBe('preserve restored usage input\n')
 }finally{await runtime.stop('parent');await server.close();rmSync(root,{recursive:true,force:true});expect(existsSync(root)).toBe(false)}
})
