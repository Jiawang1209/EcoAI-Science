import { afterEach, expect, it, vi } from 'vitest'
const fixture=vi.hoisted(()=>({table:'',fail:false}))
vi.mock('node:child_process',()=>({execFileSync:()=>{if(fixture.fail)throw new Error('ps unavailable');return fixture.table}}))
// @ts-expect-error rehearsal JavaScript helper
import {trackHandoffProcesses} from '../../scripts/handoff-owned-processes.mjs'
afterEach(()=>{fixture.fail=false;vi.restoreAllMocks()})
it.each([false,true])('only signals the witnessed instance when a PID is reused=%s',reused=>{
 fixture.table='101 1 Mon Dec 7 12:00:00 2026\n102 101 Mon Dec 7 12:00:01 2026'
 const child={pid:101,exitCode:null as number|null,signalCode:null},owned=trackHandoffProcesses(child)
 try{
  child.exitCode=0;fixture.table=`102 1 Mon Dec 7 12:00:0${reused?2:1} 2026`
  const kill=vi.spyOn(process,'kill').mockImplementation(()=>true)
  owned.killWitnessed()
  if(reused){expect(kill).not.toHaveBeenCalled();expect(owned.refresh().unknown).toEqual([102])}
  else expect(kill).toHaveBeenCalledExactlyOnceWith(102,'SIGKILL')
 }finally{owned.stop()}
})
it('retains a worker witnessed after launch when its parent exits before close',()=>{
 fixture.table='101 1 Mon Dec 7 12:00:00 2026'
 const child={pid:101,exitCode:null as number|null,signalCode:null},owned=trackHandoffProcesses(child)
 try{
  fixture.table+='\n102 101 Mon Dec 7 12:00:01 2026';expect(owned.refresh().live).toEqual([102])
  child.exitCode=0;fixture.table='102 1 Mon Dec 7 12:00:01 2026'
  const kill=vi.spyOn(process,'kill').mockImplementation(()=>true);owned.killWitnessed();expect(kill).toHaveBeenCalledExactlyOnceWith(102,'SIGKILL')
 }finally{owned.stop()}
})
it('does not interpret an unavailable process table as a clean tree',()=>{
 fixture.table='101 1 Mon Dec 7 12:00:00 2026';const owned=trackHandoffProcesses({pid:101,exitCode:null,signalCode:null})
 try{fixture.fail=true;const kill=vi.spyOn(process,'kill').mockImplementation(()=>true);expect(owned.refresh().unknown).toEqual([-1]);owned.killWitnessed();expect(kill).not.toHaveBeenCalled()}finally{owned.stop()}
})
