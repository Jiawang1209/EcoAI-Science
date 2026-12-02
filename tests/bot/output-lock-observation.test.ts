import {afterEach,expect,it} from 'vitest'
import {mkdtempSync,rmSync,writeFileSync,linkSync,renameSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {OrchestrationStore} from '../../src/orchestration/store.js'
import {OrchestrationService} from '../../src/orchestration/service.js'
import {localTaskOutputReservation} from '../../src/bot/output-locks.js'
import {reportExecutionStage} from '../../src/orchestration/execution-context.js'
const roots:string[]=[]
afterEach(()=>{for(const root of roots.splice(0))rmSync(root,{recursive:true,force:true})})
function setup(){const root=mkdtempSync(join(tmpdir(),'ecoai-lock-facts-'));roots.push(root);return root}
const tick=()=>new Promise<void>(r=>setImmediate(r))
it('shows real cross-parent blockers and keeps cancelled owners until their backend releases',async()=>{
 const root=setup(),a=new OrchestrationService(new OrchestrationStore(join(root,'a'),'a')),b=new OrchestrationService(new OrchestrationStore(join(root,'b'),'b'))
 const first=a.register('bot',['team','a','g1'],'writer-a'),second=b.register('bot',['team','b','g1'],'writer-b')
 let release!:()=>void,entered=false;const gate=new Promise<void>(r=>release=r),ctrl=new AbortController()
 const one=a.run(first.id,async signal=>{const unlock=await localTaskOutputReservation(root,['Result.csv'],signal);try{reportExecutionStage('execution');await gate;return{ok:true,output:'done'}}finally{unlock()}},ctrl.signal)
 await tick()
 const two=b.run(second.id,async signal=>{const unlock=await localTaskOutputReservation(root,['Result.csv'],signal);entered=true;unlock();return{ok:true,output:'done'}})
 try{
  await tick();expect(b.store.get(second.id)?.activity).toMatchObject({stage:'lock-wait',blockers:[{ownerSessionId:'a',childId:first.id,label:'writer-a',epoch:1}],resources:[expect.stringContaining('Result.csv')]})
  ctrl.abort();await tick();expect(entered).toBe(false);expect(a.controlPhase(first.id)).toBe('stopping')
 }finally{release();await Promise.all([one,two]);await Promise.all([a.close(),b.close()])}
 expect(entered).toBe(true);expect(b.store.get(second.id)?.timing?.lockWaitMs).toBeGreaterThanOrEqual(0)
})
it('reserves hard-link identities and conservative future case/Unicode aliases',async()=>{
 const root=setup(),signal=new AbortController().signal;writeFileSync(join(root,'Data.csv'),'old');linkSync(join(root,'Data.csv'),join(root,'alias.csv'))
 let release=await localTaskOutputReservation(root,['Data.csv'],signal),entered=false
 const waiter=localTaskOutputReservation(root,['alias.csv'],signal).then(unlock=>{entered=true;unlock()})
 try{await tick();expect(entered).toBe(false)}finally{release();await waiter}
 release=await localTaskOutputReservation(root,['Résult.CSV'],signal);entered=false
 const alias=localTaskOutputReservation(root,['re\u0301sult.csv'],signal).then(unlock=>{entered=true;unlock()})
 try{await tick();expect(entered).toBe(false)}finally{release();await alias}
})
it('refreshes replacement identities at admission without losing still-open old inode reservations',async()=>{
 const root=setup(),signal=new AbortController().signal
 writeFileSync(join(root,'out.csv'),'old');linkSync(join(root,'out.csv'),join(root,'old-link.csv'))
 const release=await localTaskOutputReservation(root,['out.csv'],signal)
 writeFileSync(join(root,'new.csv'),'new');renameSync(join(root,'new.csv'),join(root,'out.csv'));linkSync(join(root,'out.csv'),join(root,'new-link.csv'))
 const entered:string[]=[],waiters=['old-link.csv','new-link.csv'].map(name=>localTaskOutputReservation(root,[name],signal).then(unlock=>{entered.push(name);unlock()}))
 try{await tick();expect(entered).toEqual([])}finally{release();await Promise.all(waiters)}
 expect(entered.sort()).toEqual(['new-link.csv','old-link.csv'])
})
