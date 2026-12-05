/** Audit the intentional F11b legacy Team compatibility through real NDJSON, persistence and host accounting. */
import {expect,it,vi} from 'vitest'
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {OrchestrationStore} from '../../src/orchestration/store.js'
import {OrchestrationService} from '../../src/orchestration/service.js'
import {团队调度器} from '../../src/team/scheduler.js'
import {建团队,加成员,加任务,写团队} from '../../src/team/state.js'

const usage={input:10,output:2,cacheRead:1,cacheWrite:4}
const observation={elapsedMs:1,submissionAttempts:0,invalidSubmissions:0,usage}
const definition={name:'reader',description:'reader',systemPrompt:'read',filePath:'/fixture/reader.md'}
const cases=[
 {name:'malformed usage keeps successful output',ok:true,observation:{...observation,usage:{input:'invalid'}},knownTokens:0,unknownRuns:1,newline:true},
 {name:'malformed observation keeps the original failure',ok:false,observation:{...observation,elapsedMs:-1},knownTokens:0,unknownRuns:1,newline:false},
 {name:'partial usage retains known fields and keeps missing cache write unknown',ok:true,observation:{...observation,usage:{input:10,output:2,cacheRead:1}},knownTokens:13,unknownRuns:1,newline:false},
 {name:'complete usage includes cache write exactly once',ok:true,observation,knownTokens:17,unknownRuns:0,newline:true},
] as const

it.each(cases)('real persisted Team: $name',async fixture=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-team-usage-compat-'))
 let service:OrchestrationService|undefined,scheduler:团队调度器|undefined,persisted=false,spawned=0
 const teamId='usage-compat-team',owner='owner',record:Record<string,unknown>={root,case:fixture.name,conditions:'real legacy Team scheduler, Node NDJSON, disk ledger; deterministic child; no model/network'}
 try{
  const input=join(root,'input.txt');writeFileSync(input,'preserve original input\n')
  const original=readFileSync(input)
  record.inputSha256Before=createHash('sha256').update(original).digest('hex')
  const store=new OrchestrationStore(root,owner);service=new OrchestrationService(store)
  const report={type:'done',ok:fixture.ok,...(fixture.ok?{output:'retained real child result'}:{error:'original child failure'}),observation:fixture.observation}
  const script=`require('readline').createInterface({input:process.stdin}).once('line',line=>{const spec=JSON.parse(line),fs=require('fs'),path=require('path');fs.writeFileSync(path.join(spec.cwd,'actual-child.json'),JSON.stringify({pid:process.pid,cwd:spec.cwd,member:spec.member.name,provider:spec.provider,model:spec.model}));process.stdout.write(${JSON.stringify(JSON.stringify(report)+(fixture.newline?'\n':''))},()=>process.exit(0))})`
  scheduler=new 团队调度器({sessionDir:root,orchestration:service,定义:()=>[definition],跑:{context:{cwd:root,provider:'fixture-provider',model:'fixture-model'},childOf:()=>{spawned++;return{command:process.execPath,args:['-e',script]}}},onChange:()=>{},turnTimeoutMs:2000})
  const team=建团队({id:teamId,name:'usage compatibility',goal:'adapter software audit',captainSessionId:owner})
  加成员(team,{name:'reader',agent:'reader'});加任务(team,{id:'task',subject:'read fixture',assignee:'reader'})
  写团队(scheduler.dir(teamId),team);persisted=true
  await scheduler.踢一下(teamId)
  await vi.waitFor(()=>{expect(scheduler!.hasActiveTeam(teamId)).toBe(false);expect(scheduler!.读(teamId).tasks[0]!.status).toBe(fixture.ok?'completed':'failed')},{timeout:5000})
  const task=scheduler.读(teamId).tasks[0]!,child=store.list()[0]!
  expect(spawned).toBe(1);expect(task.attempt).toBe(1)
  expect(child).toMatchObject({kind:'team',state:fixture.ok?'completed':'failed',epoch:1,resultEpoch:1,result:{ok:fixture.ok}})
  expect(service.controlPhase(child.id)).toBe('drained')
  if(fixture.ok){expect(task.output).toBe('retained real child result');expect(child.result?.output).toBe('retained real child result')}
  else{expect(child.result?.error).toBe('original child failure');expect(JSON.stringify(task)).toContain('original child failure')}
  if(fixture.name.startsWith('malformed')){expect(task.observation).toBeUndefined();expect(child.result?.observation).toBeUndefined()}
  else{expect(task.observation).toEqual(fixture.observation);expect(child.result?.observation).toEqual(fixture.observation)}
  expect(service.budgetSnapshot()).toMatchObject({consumedRuns:1,inFlight:0,knownTokens:fixture.knownTokens,unknownRuns:fixture.unknownRuns})
  expect(readFileSync(input)).toEqual(original)
  expect(JSON.parse(readFileSync(join(root,'actual-child.json'),'utf8'))).toMatchObject({cwd:root,member:'reader',provider:'fixture-provider',model:'fixture-model'})
  record.liveBudget=service.budgetSnapshot();record.result=child.result;record.task={id:task.id,status:task.status,attempt:task.attempt,observation:task.observation};record.spawned=spawned
  record.child=JSON.parse(readFileSync(join(root,'actual-child.json'),'utf8'))
  record.inputSha256After=createHash('sha256').update(readFileSync(input)).digest('hex')
  service.configureBudget({maxTokens:100},service.budgetSnapshot().revision)
  expect(service.budgetSnapshot().blocked?.code).toBe(fixture.unknownRuns?'unknown-usage':undefined)
  record.tokenLimitedBudget=service.budgetSnapshot()
  await service.close();service=undefined
  const reopened=new OrchestrationStore(root,owner).budget()
  expect(reopened).toMatchObject({consumedRuns:1,knownTokens:fixture.knownTokens,unknownRuns:fixture.unknownRuns,inFlight:0})
  record.reopenedBudget=reopened
 }finally{
  try{if(persisted)scheduler?.中止全部(teamId);await service?.close();if(scheduler)await vi.waitFor(()=>expect(scheduler!.hasActiveTeam(teamId)).toBe(false),{timeout:5000})}
  finally{rmSync(root,{recursive:true,force:true});record.rootExistsAfterCleanup=existsSync(root);expect(existsSync(root)).toBe(false);const evidence=process.env.ECOAI_TEAM_USAGE_EVIDENCE;if(evidence){mkdirSync(evidence,{recursive:true});writeFileSync(join(evidence,fixture.name.replace(/[^a-z0-9]+/g,'-')+'.json'),JSON.stringify(record,null,2)+'\n')}}
 }
})
