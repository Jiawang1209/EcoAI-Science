import {expect,it} from 'vitest'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {OrchestrationStore} from '../../src/orchestration/store.js'
import {OrchestrationService} from '../../src/orchestration/service.js'
import {liveRunOverview,publicRunOverview} from '../../src/orchestration/run-overview.js'
import {taskDeliveryNotice} from '../../src/protocol/task-delivery-notice.js'
import {collaborationTaskKey} from '../../src/protocol/collaboration-settlement.js'
import {TaskContractSchema} from '../../src/protocol/task-contract.js'
it('recognizes a real drained unsubmitted review only through its exact current epoch and attempt history',async()=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-delivery-notice-')),service=new OrchestrationService(new OrchestrationStore(root,'owner')),child=service.register('team',['team','reader','g1'],'reader')
 const binding={teamId:'team',taskId:'review',attemptId:'review-1',attempt:1}
 try{
  await service.run(child.id,async()=>({ok:false,output:'',error:'ended without submit',observation:{elapsedMs:1,submissionAttempts:0,invalidSubmissions:0}}),undefined,binding)
  const snapshot=publicRunOverview(liveRunOverview(service))
  snapshot.team={id:'team',captainSessionId:'owner',name:'team',goal:'review',createdAt:1,taskSeq:1,members:[],messages:[],tasks:[{id:'review',subject:'review',status:'failed',dependencies:[],attempt:1,attemptId:'review-1',createdAt:1,updatedAt:2,contract:TaskContractSchema.parse({submission:'tool',resultType:'review'})}]}
  const key=collaborationTaskKey('team','review')
  expect(snapshot.runs[0]?.taskAttempt).toBeUndefined();expect(taskDeliveryNotice(snapshot,key)).toBe('review-unsubmitted')
  for(const corrupt of ['epoch','attempt','child','missing'] as const){
   const copy=structuredClone(snapshot)
   for(const event of copy.history!.events)if(event.type==='started'){
    if(corrupt==='epoch')event.epoch=0
    if(corrupt==='attempt')event.taskAttempt!.attemptId='prior-attempt'
    if(corrupt==='child')event.childId='foreign'
   }
   if(corrupt==='missing')copy.history={events:[],truncated:true}
   expect(taskDeliveryNotice(copy,key)).toBeUndefined()
  }
  const copy=structuredClone(snapshot);delete copy.runs[0]!.observation;expect(taskDeliveryNotice(copy,key)).toBeUndefined()
 }finally{await service.close();rmSync(root,{recursive:true,force:true})}
})
