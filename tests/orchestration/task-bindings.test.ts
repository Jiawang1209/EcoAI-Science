import {afterEach,expect,it} from 'vitest'
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {OrchestrationStore} from '../../src/orchestration/store.js'
import {OrchestrationService} from '../../src/orchestration/service.js'
import {resolveTaskSettings} from '../../src/subagent/task-tools.js'
import {TaskContractSchema} from '../../src/protocol/task-contract.js'
const roots:string[]=[]
afterEach(()=>{for(const p of roots.splice(0))rmSync(p,{recursive:true,force:true})})
function setup(){const root=mkdtempSync(join(tmpdir(),'ecoai-task-bind-'));roots.push(root);const store=new OrchestrationStore(root,'owner'),child=store.register('subagent',['call','0'],'reader');return{root,store,child}}
it('freezes contract and permissions once without retaining caller aliases or changing handoff',()=>{
 const{root,store,child}=setup(),settings=resolveTaskSettings(TaskContractSchema.parse({inputs:[]}), 'deny-risky')
 store.bindHandoff(child.id,null);store.bindTask(child.id,settings)
 settings.scope.tools.push('bash')
 expect(store.get(child.id)?.settings?.scope.tools).not.toContain('bash')
 expect(()=>store.bindTask(child.id,resolveTaskSettings(TaskContractSchema.parse({}), 'allow-all'))).toThrow(/冻结/)
 const restored=new OrchestrationStore(root,'owner')
 expect(restored.get(child.id)?.settings?.scope.access).toBe('read-only')
 expect(restored.get(child.id)?.handoffSha256).toBeNull()
})
it('persists the actual receipt epoch and removes its live binding when another turn queues',async()=>{
 const{store,child}=setup(),service=new OrchestrationService(store)
 await service.run(child.id,async()=>({ok:true,output:'',receipt:{version:1,state:'accepted',summary:'checked',deliverables:[]}}))
 expect(store.get(child.id)).toMatchObject({epoch:1,resultEpoch:1,result:{receipt:{state:'accepted'}}})
 store.update(child.id,{state:'queued'})
 expect(store.get(child.id)?.resultEpoch).toBeUndefined()
 expect(store.get(child.id)?.result?.receipt?.state).toBe('accepted')
 await service.close()
})
it('cold parsing rejects malformed settings or a receipt attached to a future epoch',()=>{
 const{root,store,child}=setup();store.update(child.id,{state:'completed',epoch:1,result:{ok:true,output:''}})
 const path=join(root,'orchestration/state.json'),raw=JSON.parse(readFileSync(path,'utf8'))
 raw.children[0].resultEpoch=2;writeFileSync(path,JSON.stringify(raw))
 expect(()=>new OrchestrationStore(root,'owner')).toThrow(/epoch|代次/)
 raw.children[0].resultEpoch=1;raw.children[0].settings={contract:{},scope:{access:'workspace-exec'}};writeFileSync(path,JSON.stringify(raw))
 expect(()=>new OrchestrationStore(root,'owner')).toThrow()
})
it('cancellation retains proved usage and diagnostic trace without publishing accepted work',async()=>{
 const{store,child}=setup(),service=new OrchestrationService(store),controller=new AbortController()
 let release!:()=>void;const gate=new Promise<void>(r=>release=r)
 const trace={omitted:0,records:[{toolCallId:'read1',name:'read',status:'done' as const,execution:'not_observed' as const}]}
 const observation={elapsedMs:1,submissionAttempts:1,invalidSubmissions:0,usage:{input:10,output:5,cacheRead:2,cacheWrite:1}}
 const pending=service.run(child.id,async()=>{await gate;return{ok:true,output:'late',trace,observation,receipt:{version:1 as const,state:'accepted' as const,summary:'checked',deliverables:[]}}},controller.signal)
 controller.abort();release();const result=await pending
 expect(result).toMatchObject({ok:false,trace,observation});expect(result.receipt).toBeUndefined()
 expect(store.budget()).toMatchObject({consumedRuns:1,knownTokens:18,unknownRuns:0,inFlight:0})
 await service.close()
})
