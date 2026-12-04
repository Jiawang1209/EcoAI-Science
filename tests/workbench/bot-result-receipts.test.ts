import {expect,it,vi} from 'vitest'
import Database from 'better-sqlite3'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {migrate} from '../../src/store/schema.js'
import {BotStore} from '../../src/store/bots.js'
import {SessionStore} from '../../src/store/sessions.js'
import {ProjectStore} from '../../src/store/projects.js'
import {TaskStore} from '../../src/store/tasks.js'
import {RunStore} from '../../src/store/runs.js'
import {SessionManager} from '../../src/session/manager.js'
import {ProjectManager} from '../../src/project/manager.js'
import {SessionTranscripts} from '../../src/workbench/events.js'
import {FakeRuntime} from '../../src/runtime/fake.js'
import {createWorkbenchBackend} from '../../src/workbench/backend.js'
import {TaskReceiptSchema,type TaskReceipt} from '../../src/protocol/task-contract.js'
import {建团队,加成员,加任务,写团队,读团队} from '../../src/team/state.js'
import type {BotRuntimeBridge} from '../../src/bot/runtime.js'
import type {成员轮结果} from '../../src/team/types.js'
import {memoryCredentials} from '../helpers/credentials.js'

const receipt=(state:TaskReceipt['state'],paths=['result.csv'])=>TaskReceiptSchema.parse({version:1,state,summary:'host-scoped decision',...(state==='accepted'?{}:{reason:'independent host rejection'}),deliverables:paths.map(path=>({stepId:'s',path,state:'observed'}))})
function returnedReceipt(summary:string){
 expect(summary.startsWith('宿主契约回执：')).toBe(true)
 return JSON.parse(summary.slice('宿主契约回执：'.length).split('\n未核验产物：')[0]!) as unknown
}
async function fixture(){
 const root=mkdtempSync(join(tmpdir(),'ecoai-bot-result-')),workspace=join(root,'workspace'),db=new Database(':memory:'),disposers:(()=>void)[]=[]
 mkdirSync(workspace);migrate(db)
 class Runtime extends FakeRuntime{botArtifacts=vi.fn()}
 const runtime=new Runtime(),registry={agents:{native:{kind:'native' as const,provider:'deepseek',model:'deepseek-flash',capabilities:[]}}}
 const store=new SessionStore(db),projectStore=new ProjectStore(db),runs=new RunStore(db),bots=new BotStore(db)
 const sessions=new SessionManager({store,registry,runtimes:{native:runtime,pty:runtime},workspaceRoot:root}),projects=new ProjectManager({projects:projectStore,sessions:store,runs,registry})
 let bridge!:BotRuntimeBridge
 const backend=createWorkbenchBackend({projects,projectStore,sessions,runs,bots,configureBots:value=>{bridge=value},tasks:new TaskStore(db),registry,credentials:memoryCredentials(),events:new SessionTranscripts({terminalMaxChars:10000}),scratchRoot:join(root,'scratch'),注册收摊:dispose=>disposers.push(dispose)})
 try{
  const owner=(await backend.createTask({workspace,agentId:'native'}) as {sessionId:string}).sessionId
  const memberSession=(await backend.createTask({workspace,agentId:'native'}) as {sessionId:string}).sessionId
  const {bot}=await backend.createBot({name:'result-writer',role:'document',instructions:'test only'}) as {bot:{id:string}}
  const team=建团队({id:'result-team',name:'result',goal:'test result delivery',captainSessionId:owner}),member=加成员(team,{name:'writer',agent:'bot',botId:bot.id}),task=加任务(team,{subject:'write',assignee:'writer'})
  member.sessionId=memberSession;task.attempt=1;task.attemptId='attempt-1'
  const resultId=`${team.id}:${task.id}:${task.attemptId}`
  return{root,workspace,bridge,bots,runtime,team,member,task,owner,resultId,event:(result:成员轮结果)=>({team,member,taskId:task.id,attemptId:task.attemptId!,result}),async close(){try{await sessions.stopAll();for(const dispose of disposers)dispose()}finally{db.close();rmSync(root,{recursive:true,force:true})}}}
 }catch(error){await sessions.stopAll();for(const dispose of disposers)dispose();db.close();rmSync(root,{recursive:true,force:true});throw error}
}

it.each(['accepted','blocked','invalid'] as const)('delivers the authoritative %s host decision and promotes only accepted structured paths',async state=>{
 const f=await fixture(),host=receipt(state)
 try{
  writeFileSync(join(f.workspace,'result.csv'),'host result')
  await f.bridge.result(f.owner,f.event({ok:state==='accepted',output:'model claimed something else',error:'MODEL_ERROR',receipt:host}))
  const row=f.bots.getResult(f.resultId)!
  expect(returnedReceipt(row.summary)).toEqual(host)
  expect(row.status).toBe(state==='accepted'?'completed':'failed')
  expect(row.artifacts).toEqual(state==='accepted'?[join(f.workspace,'result.csv')]:[])
  expect(f.runtime.botArtifacts.mock.calls[0]?.at(-1)).toEqual(row.artifacts)
 }finally{await f.close()}
})

it.each([true,false])('preserves uncontracted result behavior for ok=%s',async ok=>{
 const f=await fixture()
 try{
  writeFileSync(join(f.workspace,'legacy.csv'),'legacy')
  await f.bridge.result(f.owner,f.event({ok,output:'`legacy.csv`',...(ok?{}:{error:'legacy error'})}))
  const row=f.bots.getResult(f.resultId)!
  expect(row.summary).toBe(ok?'`legacy.csv`':'legacy error');expect(row.artifacts).toEqual([join(f.workspace,'legacy.csv')])
 }finally{await f.close()}
})

it('retains missing-file caveats and rejects outside references from an accepted receipt',async()=>{
 const f=await fixture(),host=receipt('accepted',['missing.csv','../outside.csv','a`b.csv','a`b.csv'])
 try{
  writeFileSync(join(f.root,'outside.csv'),'outside workspace');writeFileSync(join(f.workspace,'a`b.csv'),'inside workspace')
  await f.bridge.result(f.owner,f.event({ok:true,output:'no Markdown paths here',receipt:host}))
  const row=f.bots.getResult(f.resultId)!
  expect(row.artifacts).toEqual([join(f.workspace,'a`b.csv')])
  expect(row.summary).toContain('未核验产物：'+join(f.workspace,'missing.csv'))
 }finally{await f.close()}
})

it('retains host receipt information without fabricating artifacts when the member session is unavailable',async()=>{
 const f=await fixture(),host=receipt('accepted')
 try{
  delete f.member.sessionId
  await f.bridge.result(f.owner,f.event({ok:true,output:'model output',receipt:host}))
  const row=f.bots.getResult(f.resultId)!
  expect(returnedReceipt(row.summary)).toEqual(host);expect(row.artifacts).toEqual([])
 }finally{await f.close()}
})

it('recovers the receipt from a saved team exactly once without rerunning the settled member',async()=>{
 const f=await fixture(),host=receipt('accepted'),start=vi.spyOn(f.runtime,'start')
 try{
  writeFileSync(join(f.workspace,'result.csv'),'saved result')
  f.task.status='completed';f.task.output='model-only output';f.task.receipt=host
  const dir=join(f.root,'saved-team');写团队(dir,f.team);const saved=读团队(dir)!
  await f.bridge.recover!(f.owner,saved);await f.bridge.recover!(f.owner,saved)
  expect(f.bots.pendingResults(f.owner)).toHaveLength(1)
  const row=f.bots.getResult(f.resultId)!
  expect(returnedReceipt(row.summary)).toEqual(host);expect(row.artifacts).toEqual([join(f.workspace,'result.csv')])
  expect(start).not.toHaveBeenCalled()
 }finally{start.mockRestore();await f.close()}
})

it.each(['completed','failed','cancelled'] as const)('does not recover an adopted %s task as a new Bot delivery',async status=>{
 const f=await fixture(),host=receipt('accepted'),start=vi.spyOn(f.runtime,'start')
 try{
  writeFileSync(join(f.workspace,'result.csv'),'preserved adopted result')
  f.task.status='completed';f.task.output='source result';f.task.receipt=host
  await f.bridge.result(f.owner,f.event({ok:true,output:f.task.output,receipt:host}))
  const original=f.bots.getResult(f.resultId)!
  const derived=structuredClone(f.team);derived.id='derived-team'
  derived.tasks[0]!.status=status
  derived.tasks[0]!.reusedFrom={teamId:f.team.id,stateRevision:1,itemId:'a'}
  const current=加任务(derived,{subject:'current result',assignee:f.member.name})
  current.status='completed';current.attempt=1;current.attemptId='current-attempt';current.output='current result';current.receipt=host
  const sourceDir=join(f.root,'source'),derivedDir=join(f.root,'derived')
  写团队(sourceDir,f.team);写团队(derivedDir,derived)
  const sourceBytes=readFileSync(join(sourceDir,'team.json')),derivedBytes=readFileSync(join(derivedDir,'team.json'))
  const saved=读团队(derivedDir)!
  await f.bridge.recover!(f.owner,saved);await f.bridge.recover!(f.owner,saved)
  expect(f.bots.pendingResults(f.owner)).toHaveLength(2)
  expect(f.bots.pendingResults(f.owner).some(r=>r.teamId===derived.id&&r.taskId===f.task.id)).toBe(false)
  expect(f.bots.getResult(`${derived.id}:${current.id}:${current.attemptId}`)).toMatchObject({status:'completed'})
  expect(f.bots.getResult(f.resultId)).toEqual(original)
  expect(f.runtime.botArtifacts).toHaveBeenCalledTimes(2)
  expect(start).not.toHaveBeenCalled()
  expect(readFileSync(join(sourceDir,'team.json'))).toEqual(sourceBytes)
  expect(readFileSync(join(derivedDir,'team.json'))).toEqual(derivedBytes)
  expect(readFileSync(join(f.workspace,'result.csv'),'utf8')).toBe('preserved adopted result')
 }finally{start.mockRestore();await f.close()}
})
