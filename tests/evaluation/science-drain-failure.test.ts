import {expect,it,vi} from 'vitest'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {runScienceBaseline} from '../../scripts/evaluate-science-pipeline.js'
import {OrchestrationService} from '../../src/orchestration/service.js'
import {团队调度器} from '../../src/team/scheduler.js'

it('drains the actual coordinator even when scheduler cancellation persistence throws',async()=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-drain-failure-')),owners=new Set<OrchestrationService>()
 const originalRegister=OrchestrationService.prototype.register,originalClose=OrchestrationService.prototype.close
 const register=vi.spyOn(OrchestrationService.prototype,'register').mockImplementation(function(this:OrchestrationService,...args:Parameters<typeof originalRegister>){owners.add(this);return originalRegister.apply(this,args)})
 const close=vi.spyOn(OrchestrationService.prototype,'close')
 const stop=vi.spyOn(团队调度器.prototype,'中止全部').mockImplementationOnce(()=>{throw new Error('injected persistence failure')})
 try{
  await expect(runScienceBaseline(root)).rejects.toThrow('injected persistence failure')
  expect(owners.size).toBeGreaterThan(0)
  expect(close).toHaveBeenCalled()
 }finally{
  stop.mockRestore();register.mockRestore();close.mockRestore()
  for(const owner of owners)await originalClose.call(owner)
  rmSync(root,{recursive:true,force:true})
 }
},30000)
