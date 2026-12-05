import {expect,it,vi} from 'vitest'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {NativeRuntime} from '../../src/runtime/native.js'
import {团队调度器,type BotMemberRun} from '../../src/team/scheduler.js'
import {建团队,加成员,加任务,写团队,读团队} from '../../src/team/state.js'
import {startPipeline,recoverPipeline} from '../../src/team/science-pipeline.js'
import {AnalysisRouteSchema} from '../../src/protocol/analysis-route.js'
import {captureFileVersions} from '../../src/artifacts/task-versions.js'

for(const mode of ['pipeline','pipeline-running','approved','ordinary','finished','foreign'] as const)it(`Bot task message admission: ${mode}`,async()=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-frozen-bot-message-')),sessionDir=join(root,'session')
 const runtime=new NativeRuntime({skills:{},subagents:{},checkpoints:false}),calls:BotMemberRun[]=[]
 const scheduler=new 团队调度器({sessionDir,定义:()=>[],跑:{context:{cwd:root,provider:'unused',model:'unused'},childOf:()=>{throw new Error('No child process permitted by this boundary fixture')}},onChange:()=>{},memberRunner:async request=>{calls.push(request);return{ok:true,output:'ordinary supplementary answer'}}})
 const team=建团队({id:mode==='approved'?'plan_'+'a'.repeat(24):'fixture-team',name:mode,goal:'saved task',captainSessionId:mode==='foreign'?'another-owner':'owner'})
 try{
  writeFileSync(join(root,'in.csv'),'x\n1\n');writeFileSync(join(root,'out.csv'),'mean\n1\n')
  加成员(team,{name:'check',agent:'bot-check',botId:'check'})
  if(mode==='pipeline'||mode==='pipeline-running'){
   for(const name of ['analyze','review'])加成员(team,{name,agent:'bot-'+name,botId:name})
   const route=AnalysisRouteSchema.parse({routeId:'route',revision:1,updatedAt:1,title:'saved route',goal:'mean',dataContext:[],steps:[{id:'s',title:'mean',purpose:'confirmed',inputs:['in.csv'],outputs:['out.csv'],dependencies:[],status:'pending',blockers:[],cases:[],deliverables:[],execution:{state:'not_run',note:'saved'},verification:{state:'unreviewed',note:'saved'},needsReview:true,notes:[]}]})
   startPipeline(team,'saved',{route,initialVersions:await captureFileVersions(root,['in.csv']),stepId:'s',inputs:['in.csv'],outputs:['out.csv'],members:{check:'check',analyze:'analyze',review:'review'},instructions:'confirmed',requireExecution:false,maxRevisions:1})
   if(mode==='pipeline')recoverPipeline(team)
  }else{
   const task=加任务(team,{subject:'already completed',assignee:'check'});task.status='completed'
   if(mode==='approved'){
    team.approvedPlan={version:1,owner:'owner',planId:'approved',planVersion:1,markdownHash:'a'.repeat(64),teamId:team.id,externalInputs:[],tasks:[{taskId:task.id,planTaskId:'work',memberName:'check',review:false}]}
    team.approvedPlanPaused=true
   }
   if(mode==='finished')team.finishedAt=Date.now()
  }
  写团队(scheduler.dir(team.id),team)
  // Boundary fixture uses real persisted Team/scheduler; no Pi session is started here.
  const controls=(runtime as unknown as {botTeams:Map<string,unknown>}).botTeams
  controls.set('owner',{scheduler,current:{id:team.id},create:async()=>{throw new Error('No new team allowed')}})
  const file=join(scheduler.dir(team.id),'team.json'),before=readFileSync(file),beforeTasks=structuredClone(team.tasks)
  const pending=runtime.messageBotTask('owner',team.id,team.tasks[0]!.id,'SUPPLEMENTARY_DIRECTION_MARKER')
  if(mode==='ordinary'){
   await pending
   await vi.waitFor(()=>expect(scheduler.几个在跑()).toBe(0))
   expect(calls).toHaveLength(1);expect(calls[0]!.taskId).toBeUndefined();expect(calls[0]!.prompt).toContain('SUPPLEMENTARY_DIRECTION_MARKER')
   const after=读团队(scheduler.dir(team.id))!
   expect(after.tasks).toEqual(beforeTasks);expect(after.members[0]!.turns).toBe(1)
   expect(after.messages.find(m=>m.content==='SUPPLEMENTARY_DIRECTION_MARKER')?.deliveredAt).toBeDefined()
  }else{
   await expect(pending).rejects.toThrow((mode==='pipeline'||mode==='pipeline-running')?/固定阶段/:mode==='approved'?/冻结/:mode==='finished'?/已经结束/:/不属于/)
   expect(readFileSync(file)).toEqual(before);expect(calls).toEqual([])
  }
  expect(readFileSync(join(root,'in.csv'),'utf8')).toBe('x\n1\n');expect(readFileSync(join(root,'out.csv'),'utf8')).toBe('mean\n1\n')
 }finally{
  try{if(scheduler.几个在跑())scheduler.中止全部(team.id);await vi.waitFor(()=>expect(scheduler.几个在跑()).toBe(0))}finally{rmSync(root,{recursive:true,force:true})}
 }
})
