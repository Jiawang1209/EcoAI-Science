import {afterEach, expect, it, vi} from 'vitest'
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {OrchestrationStore} from '../../src/orchestration/store.js'
import {OrchestrationService} from '../../src/orchestration/service.js'
import {liveRunOverview, readRunOverview} from '../../src/orchestration/run-overview.js'

const roots: string[] = []
afterEach(() => {vi.useRealTimers(); for (const root of roots.splice(0)) rmSync(root, {recursive:true, force:true})})
function setup() {
  const root=mkdtempSync(join(tmpdir(),'ecoai-run-facts-')); roots.push(root)
  const store=new OrchestrationStore(root,'owner'), service=new OrchestrationService(store)
  const child=service.register('subagent',['call','0'],'reader')
  return {root,store,service,child}
}
it('settles only observed stage time and bounds host history without recording model output',async()=>{
  vi.useFakeTimers(); const {store,service,child}=setup()
  const epoch=store.beginRun(child.id)
  store.observeStage(child.id,epoch,'preflight');vi.setSystemTime(Date.now()+25)
  store.observeStage(child.id,epoch,'execution');vi.setSystemTime(Date.now()+40)
  store.settleRun(child.id,epoch,{ok:true,output:'private model reply'},false)
  const view=liveRunOverview(service)
  expect(view.runs[0]?.timing).toEqual({preflightMs:25,executionMs:40})
  expect(view.runs[0]?.activity).toBeUndefined()
  expect(JSON.stringify(view)).not.toContain('private model reply')
  for(let n=0;n<300;n++)store.recordEvent({type:'budget-configured'})
  expect(store.history().events).toHaveLength(256)
  expect(store.history().truncated).toBe(true)
  const seq=store.history().events.map(e=>e.seq)
  expect(seq.every((n,i)=>i===0||n>seq[i-1]!)).toBe(true)
  await service.close()
})
it('rejects forged event and active epoch ownership during cold reads without writing',()=>{
  const {root,store,child}=setup();store.beginRun(child.id)
  const file=join(root,'orchestration/state.json'),raw=JSON.parse(readFileSync(file,'utf8'))
  for(const mutate of [(s:any)=>{s.budget.active[0].epoch++},(s:any)=>{s.events[0].childId='other'}]){
    const forged=structuredClone(raw);mutate(forged);const bytes=JSON.stringify(forged);writeFileSync(file,bytes)
    expect(()=>readRunOverview(root,'owner')).toThrow();expect(readFileSync(file,'utf8')).toBe(bytes)
  }
})
it('still cancels and awaits real cleanup when persisting a cancellation event fails',async()=>{
  const {store,service,child}=setup();let release!:()=>void,aborted=false
  const gate=new Promise<void>(r=>release=r)
  const run=service.run(child.id,async signal=>{signal.addEventListener('abort',()=>aborted=true);await gate;return{ok:true,output:'late'}})
  vi.spyOn(store,'recordEvent').mockImplementation(()=>{throw new Error('disk unavailable')})
  expect(service.interrupt(child.id)).toBe(true);expect(aborted).toBe(true)
  expect(service.controlPhase(child.id)).toBe('stopping');expect(service.hasPendingWork).toBe(true)
  expect(service.observationIssue).toBeTruthy()
  release();expect((await run).ok).toBe(false);await service.close()
  expect(service.hasPendingWork).toBe(false)
})
it('reports failed active settlement during close instead of claiming the persisted run drained',async()=>{
 const {store,service,child}=setup();let release!:()=>void
 const gate=new Promise<void>(r=>release=r)
 const run=service.run(child.id,async()=>{await gate;return{ok:true,output:'done'}})
 const result=run.catch(error=>error)
 vi.spyOn(store,'settleRun').mockImplementation(()=>{throw new Error('disk unavailable')})
 const closing=service.close();const observed=closing.catch(error=>error)
 release();expect(await result).toBeInstanceOf(Error)
 expect(await observed).toBeInstanceOf(AggregateError)
 expect(service.hasPendingWork).toBe(false)
 expect(store.budget().inFlight).toBe(1)
})
