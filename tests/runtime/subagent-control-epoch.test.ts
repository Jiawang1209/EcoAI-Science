import {expect,it} from 'vitest'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {NativeRuntime} from '../../src/runtime/native.js'
import {OrchestrationStore} from '../../src/orchestration/store.js'
import {OrchestrationService} from '../../src/orchestration/service.js'
import {SubagentControlActionSchema} from '../../src/protocol/subagent-control.js'
const gate=()=>{let release!:()=>void;const promise=new Promise<void>(r=>release=r);return{promise,release}}
it('requires an inspected positive epoch for interrupt requests',()=>{
 for(const raw of [{action:'interrupt'},{action:'interrupt',expectedEpoch:0},{action:'interrupt',expectedEpoch:-1}])expect(SubagentControlActionSchema.safeParse(raw).success).toBe(false)
 expect(SubagentControlActionSchema.safeParse({action:'interrupt',expectedEpoch:1}).success).toBe(true)
})
it.each(['running','queued'] as const)('an old stop cannot interrupt the next %s assignment of the same child',async phase=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-stop-epoch-')),service=new OrchestrationService(new OrchestrationStore(root,'owner'),1),child=service.register('subagent',['call','0'],'reader'),hold=gate()
 let signal:AbortSignal|undefined,interrupts=0,work:Promise<unknown>|undefined,blocker:Promise<unknown>|undefined
 const runtime={orchestrations:new Map([['owner',service]]),orchestrationControls:new Map([['owner',{mailbox:{interrupt:(id:string)=>{interrupts++;return service.interrupt(id)}}}]])} as unknown as NativeRuntime
 try{
  await service.run(child.id,async()=>({ok:true,output:'first'}));const old=service.store.get(child.id)!.epoch
  if(phase==='queued'){const other=service.register('subagent',['other','0'],'other');blocker=service.run(other.id,async()=>{await hold.promise;return{ok:true,output:'other'}})}
  work=service.run(child.id,async current=>{signal=current;await hold.promise;return{ok:true,output:'second'}})
  await expect(NativeRuntime.prototype.controlSubagent.call(runtime,'owner','call',0,{action:'interrupt',expectedEpoch:old})).rejects.toThrow(/epoch|代次|活跃/)
  expect(interrupts).toBe(0);expect(signal?.aborted??false).toBe(false)
  if(phase==='running'){
   const current=service.store.get(child.id)!.epoch
   await expect(NativeRuntime.prototype.controlSubagent.call(runtime,'owner','call',0,{action:'interrupt',expectedEpoch:current})).resolves.toMatchObject({phase:'stopping',epoch:current})
   expect(signal?.aborted).toBe(true);expect(interrupts).toBe(1)
  }
 }finally{hold.release();await work;await blocker;await service.close();rmSync(root,{recursive:true,force:true})}
})
