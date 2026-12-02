import {afterEach,expect,it} from 'vitest'
import {mkdtempSync,rmSync,mkdirSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {runChildTask} from '../../src/subagent/child-task.js'
import {SubagentExecutor} from '../../src/subagent/executor.js'
import {跑一轮} from '../../src/team/runner.js'
import {OrchestrationStore} from '../../src/orchestration/store.js'
import {OrchestrationService} from '../../src/orchestration/service.js'
import {createSubagentOrchestration} from '../../src/subagent/orchestration.js'
import {子运行目录} from '../../src/subagent/run-dir.js'

const roots:string[]=[]
afterEach(()=>{for(const p of roots.splice(0))rmSync(p,{recursive:true,force:true})})
const definition={name:'reader',description:'reader',systemPrompt:'read',filePath:'/unused'}
const observation={elapsedMs:1,submissionAttempts:0,invalidSubmissions:0,usage:{input:10,output:2,cacheRead:1,cacheWrite:0}}
function root(){const p=mkdtempSync(join(tmpdir(),'ecoai-usage-adapter-'));roots.push(p);return p}
it.each([false,true])('child final receipts retain usage on success or failure (%s)',async fails=>{
 const p=root()
 const result=await runChildTask({agent:'reader',task:'read',systemPrompt:'read',provider:'p',model:'m',cwd:p,agentDir:p},async()=>{
  let emit:(e:unknown)=>void=()=>{}
  return{subscribe:fn=>{emit=fn;return()=>{}},usage:()=>observation.usage,prompt:async()=>{emit({type:'message_update',assistantMessageEvent:{type:'text_delta',delta:'done'}});if(fails)throw new Error('request failed')}}
 })
 expect(result.ok).toBe(!fails)
 expect(result.observation).toMatchObject({usage:observation.usage,submissionAttempts:0,invalidSubmissions:0})
})
it.each([false,true])('real ordinary child NDJSON charges host usage once (%s)',async fails=>{
 const p=root(),store=new OrchestrationStore(p,'owner'),service=new OrchestrationService(store)
 const report={type:'done',ok:!fails,...(fails?{error:'model failed'}:{output:'done'}),observation}
 const executor=new SubagentExecutor({context:{provider:'p',model:'m',cwd:p,agentDirOf:()=>p},orchestration:{service,addressOf:()=>['call','0']},childOf:()=>({command:process.execPath,args:['-e',`process.stdout.write(${JSON.stringify(JSON.stringify(report)+'\n')})`]})})
 try{
  const result=await executor.run({mode:'single',agent:'reader',task:'read'},[definition])
  expect(result.results[0]).toMatchObject({ok:!fails,observation})
  expect(service.budgetSnapshot()).toMatchObject({knownTokens:13,unknownRuns:0,consumedRuns:1})
 }finally{await service.close()}
})
it.each([false,true])('real legacy Team child keeps the same receipt (%s)',async fails=>{
 const p=root(),report={type:'done',ok:!fails,...(fails?{error:'model failed'}:{output:'done'}),observation}
 const result=await 跑一轮({definition,memberName:'reader',teamId:'team',prompt:'read',systemPrompt:'read',sessionDir:p,resume:false,agentDir:p},{context:{provider:'p',model:'m',cwd:p},onCall:async()=>'',childOf:()=>({command:process.execPath,args:['-e',`process.stdout.write(${JSON.stringify(JSON.stringify(report)+'\n')});process.exit(0)`]})})
 expect(result).toMatchObject({ok:!fails,observation})
})
it('ignores malformed child usage without losing its result or inventing known usage',async()=>{
 const p=root(),store=new OrchestrationStore(p,'owner'),service=new OrchestrationService(store)
 const executor=new SubagentExecutor({context:{provider:'p',model:'m',cwd:p,agentDirOf:()=>p},orchestration:{service,addressOf:()=>['call','0']},childOf:()=>({command:process.execPath,args:['-e',`console.log(JSON.stringify({type:'done',ok:true,output:'done',observation:{...${JSON.stringify(observation)},usage:{input:'invalid'}}}))`]})})
 try{expect((await executor.run({mode:'single',agent:'reader',task:'read'},[definition])).results[0]?.ok).toBe(true);expect(service.budgetSnapshot()).toMatchObject({knownTokens:0,unknownRuns:1})}finally{await service.close()}
})
it.each([true,false])('background start and continuation preserve actual receipts in the same budget (%s)',async ok=>{
 const p=root(),store=new OrchestrationStore(p,'owner'),service=new OrchestrationService(store)
 mkdirSync(join(p,'.dawn/agents'),{recursive:true});writeFileSync(join(p,'.dawn/agents/reader.md'),'---\nname: reader\ndescription: read\n---\nread')
 const report={type:'done',ok,...(ok?{output:'done'}:{error:'failed'}),observation}
 const adapter=createSubagentOrchestration({sessionId:'owner',projectRoot:p,context:{provider:'p',model:'m',cwd:p,agentDirOf:()=>p},运行目录:(call,index)=>子运行目录(p,call,index),emit:()=>{},childOf:()=>({command:process.execPath,args:['-e',`let raw='';process.stdin.on('data',d=>raw+=d).on('end',()=>{const s=JSON.parse(raw),fs=require('fs'),path=require('path');fs.mkdirSync(s.transcript.dir,{recursive:true});fs.writeFileSync(path.join(s.transcript.dir,'session.jsonl'),'');console.log(${JSON.stringify(JSON.stringify(report))})})`]})},service,()=>{},error=>{throw error})
 try{
  const {child}=adapter.start('reader','read','background')
  await adapter.mailbox.settled()
  expect(store.get(child.id)?.result).toMatchObject({ok,observation})
  expect(store.budget()).toMatchObject({consumedRuns:1,knownTokens:13,unknownRuns:0})
  adapter.mailbox.send(child.id,'continue','follow-up');await adapter.mailbox.settled()
  expect(store.get(child.id)?.result).toMatchObject({ok,observation})
  expect(store.budget()).toMatchObject({consumedRuns:2,knownTokens:26,unknownRuns:0})
 }finally{await adapter.mailbox.close()}
})
