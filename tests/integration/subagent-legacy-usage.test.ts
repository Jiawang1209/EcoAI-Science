import {beforeAll,expect,it} from 'vitest'
import {existsSync,mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
// @ts-expect-error shared private localhost model fixture
import {startMockInferenceServer,mockModelsJson} from '../../scripts/mock-inference-server.mjs'
import {createSubagentTool,createSubagentFollowUp,type SubagentToolOptions} from '../../src/subagent/tool.js'
import {SubagentExecutor} from '../../src/subagent/executor.js'
import {loadSubagentDefinitions} from '../../src/subagent/definitions.js'
import {会话文件} from '../../src/subagent/run-dir.js'
import {OrchestrationStore} from '../../src/orchestration/store.js'
import {OrchestrationService} from '../../src/orchestration/service.js'
import {CHILD_ENTRY,RUN_AS_NODE} from '../../src/subagent/protocol.js'
const repo=resolve(import.meta.dirname,'../..'),entry=join(repo,'dist/electron',CHILD_ENTRY),electron=createRequire(import.meta.url)('electron') as string
const hash=(file:string)=>createHash('sha256').update(readFileSync(file)).digest('hex')
beforeAll(()=>expect(existsSync(entry),'build the actual Electron child before this suite').toBe(true))
for(const mode of ['adapter','executor','retry','tracked','fresh'] as const)it(`actual Pi history coverage with a new coordinator: ${mode}`,async()=>{
 const server=await startMockInferenceServer({}),root=mkdtempSync(join(tmpdir(),'ecoai-legacy-usage-')),run=join(root,'subagents/call/0')
 let service:OrchestrationService|undefined,spawns=0
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);timer.unref()
 try{
  mkdirSync(join(root,'.dawn/agents'),{recursive:true});writeFileSync(join(root,'.dawn/agents/reader.md'),'---\nname: reader\ndescription: private history reader\ntools: read\n---\nRead only.\n')
  const input=join(root,'in.csv');writeFileSync(input,'x\n1\n2\n');const inputHash=hash(input),models=join(root,'models.json');writeFileSync(models,JSON.stringify(mockModelsJson(server.url)))
  const options:SubagentToolOptions={sessionId:'owner',projectRoot:root,emit:()=>{},context:{cwd:root,provider:'deepseek',model:'deepseek-flash',modelsPath:models,credentials:{deepseek:'mock-key-not-a-real-secret'},agentDirOf:()=>run},childOf:()=>{spawns++;return{command:electron,args:[entry],env:{[RUN_AS_NODE]:'1'},supportsSteering:true}}}
  const hasSeed=mode!=='fresh'
  if(mode==='tracked'){service=new OrchestrationService(new OrchestrationStore(root,'owner'));options.orchestration=service}
  let seedFile:string|undefined,seedText='',seedRequests=0
  if(hasSeed){
   const seed=await createSubagentTool(options).execute('call',{agent:'reader',task:'private history seed turn'},controller.signal)
   expect(seed.isError).toBeFalsy();seedFile=会话文件(run);expect(seedFile).toBeTruthy();seedText=readFileSync(seedFile!,'utf8');seedRequests=server.requests.length
   expect(seedText).toContain('private history seed turn');expect(seedRequests).toBe(1)
  }
  if(!service){expect(existsSync(join(root,'orchestration/state.json'))).toBe(false);service=new OrchestrationService(new OrchestrationStore(root,'owner'));options.orchestration=service}
  const before=service.store.list(),seedHash=seedFile?hash(seedFile):null
  let ok:boolean
  if(mode==='executor'){
   const executor=new SubagentExecutor({context:options.context,childOf:options.childOf,orchestration:{service,addressOf:()=>['call','0']}})
   ok=(await executor.续问(0,'reader','private history continuation',loadSubagentDefinitions(root).agents,controller.signal)).ok
  }else if(mode==='adapter'||mode==='tracked')ok=(await createSubagentFollowUp(options)('call',0,'reader','private history continuation',controller.signal)).ok
  else ok=!(await createSubagentTool(options).execute('call',{agent:'reader',task:'private history new dispatch'},controller.signal)).isError
  const child=service.store.list()[0]!,totals=child.usageTotals!,budget=service.budgetSnapshot(),latest=会话文件(run),historical=hasSeed&&mode!=='tracked'
  const evidence={mode,hasSeed,spawns,seedRequests,currentRequests:server.requests.length-seedRequests,before,child,budget,seedTranscriptLines:seedText?seedText.trim().split('\n').length:0,sameTranscript:latest===seedFile,seedPrefixPreserved:seedFile?readFileSync(seedFile,'utf8').startsWith(seedText):null,seedHashUnchanged:seedFile?hash(seedFile)===seedHash:null,inputPreserved:hash(input)===inputHash,controllerAborted:controller.signal.aborted,ok,requests:server.requests}
  const dir=process.env.ECOAI_LEGACY_USAGE_EVIDENCE_DIR
  if(dir){mkdirSync(dir,{recursive:true});writeFileSync(join(dir,`${mode}.json`),JSON.stringify(evidence,null,2))}
  expect(ok).toBe(true);expect(controller.signal.aborted).toBe(false);expect(hash(input)).toBe(inputHash);expect(server.requests.length-seedRequests).toBe(1);expect(spawns).toBe(hasSeed?2:1)
  const epochs=mode==='tracked'?2:1
  expect(totals).toMatchObject({source:'host-epoch-deltas',coverageVersion:2,input:12*epochs,output:8*epochs,settledEpochs:epochs,unknownEpochs:epochs,lastSettledEpoch:epochs})
  expect(budget).toMatchObject({consumedRuns:epochs,knownTokens:20*epochs,unknownRuns:epochs,legacyRuns:0,inFlight:0})
  expect(totals.legacyHistory).toBe(historical?true:undefined)
  expect(totals.partial).toEqual(historical?['input','output','cacheRead','cacheWrite']:['cacheRead','cacheWrite'])
  if(historical)expect(before).toHaveLength(0)
  if(hasSeed){
   expect(readFileSync(seedFile!,'utf8').startsWith(seedText)).toBe(true)
   if(mode==='retry'){expect(latest).not.toBe(seedFile);expect(hash(seedFile!)).toBe(seedHash)}
   else{expect(latest).toBe(seedFile);expect(readFileSync(seedFile!,'utf8').length).toBeGreaterThan(seedText.length);expect(JSON.stringify(server.requests.at(-1))).toContain('private history seed turn')}
  }
  const state=join(root,'orchestration/state.json'),beforeRead=hash(state),restored=new OrchestrationStore(root,'owner')
  expect(restored.get(child.id)?.usageTotals).toEqual(totals);expect(hash(state)).toBe(beforeRead)
  if(dir)writeFileSync(join(dir,`${mode}.json`),JSON.stringify({...evidence,assertionsPassed:true,persistedTotalsSame:true,stateReadOnly:true},null,2))
 }finally{clearTimeout(timer);controller.abort();try{await service?.close()}finally{try{await server.close()}finally{rmSync(root,{recursive:true,force:true})}}}
})
