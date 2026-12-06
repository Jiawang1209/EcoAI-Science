import {afterEach,expect,it,vi} from 'vitest'
// @ts-expect-error public rehearsal JavaScript helper
import {downloadRehearsalUpdate} from '../../scripts/rehearsal-ui.mjs'

function updatePage(readyAt:number|null){
 let clicks=0
 const page={
  locator:()=>({waitFor:async()=>{},click:async()=>{clicks++}}),
  getByRole:()=>({waitFor:({timeout}:{timeout:number})=>new Promise<void>((resolve,reject)=>{
   let ready:ReturnType<typeof setTimeout>|undefined
   const deadline=setTimeout(()=>{if(ready)clearTimeout(ready);reject(Error('owned update never became ready before its deadline'))},timeout)
   if(readyAt!==null)ready=setTimeout(()=>{clearTimeout(deadline);resolve()},readyAt)
  })}),
 }
 return{page,clicks:()=>clicks}
}
function observe(promise:Promise<void>){
 let state='pending'
 const done=promise.then(()=>{state='ready'},()=>{state='rejected'})
 return{state:()=>state,done}
}
afterEach(()=>{vi.clearAllTimers();vi.useRealTimers()})

it('allows a real ZIP that becomes ready after ninety seconds within its explicit three-minute budget',async()=>{
 vi.useFakeTimers();const fixture=updatePage(90_000)
 const run=observe(downloadRehearsalUpdate(fixture.page,{readyTimeoutMs:180_000}))
 await vi.advanceTimersByTimeAsync(90_000)
 expect(run.state()).toBe('ready');expect(fixture.clicks()).toBe(1);await run.done
})
it('keeps the explicit real ZIP wait pending until its three-minute limit and rejects missing readiness',async()=>{
 vi.useFakeTimers();const run=observe(downloadRehearsalUpdate(updatePage(null).page,{readyTimeoutMs:180_000}))
 await vi.advanceTimersByTimeAsync(179_999);expect(run.state()).toBe('pending')
 await vi.advanceTimersByTimeAsync(1);expect(run.state()).toBe('rejected');await run.done
})
it('retains the one-minute default limit for a fake package that never becomes ready',async()=>{
 vi.useFakeTimers();const run=observe(downloadRehearsalUpdate(updatePage(null).page))
 await vi.advanceTimersByTimeAsync(59_999);expect(run.state()).toBe('pending')
 await vi.advanceTimersByTimeAsync(1);expect(run.state()).toBe('rejected');await run.done
})
it('returns as soon as a small fake package is ready without waiting for the budget',async()=>{
 vi.useFakeTimers();const run=observe(downloadRehearsalUpdate(updatePage(1_000).page))
 await vi.advanceTimersByTimeAsync(1_000);expect(run.state()).toBe('ready');await run.done
})
