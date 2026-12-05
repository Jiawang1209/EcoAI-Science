import {beforeEach,expect,it,vi} from 'vitest'
import {existsSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createEvaluationHostLease} from '../../scripts/evaluation-scope.js'
const fake=vi.hoisted(()=>({app:{setPath:vi.fn(),setName:vi.fn(),whenReady:vi.fn(),exit:vi.fn(),on:vi.fn(),off:vi.fn()},loadRegistry:vi.fn()}))
vi.mock('electron',()=>({app:fake.app,safeStorage:{}}))
vi.mock('../../src/config/loader.js',async original=>({...await original<object>(),loadRegistry:fake.loadRegistry}))
beforeEach(()=>{vi.resetModules();vi.clearAllMocks()})

it.each(['ready-failure','startup-cancel'] as const)('cleans the private Electron host on %s before reading a profile',async kind=>{
 const argv=process.argv,exitCode=process.exitCode,before=process.listeners('SIGINT'),on=vi.spyOn(process,'on'),log=vi.spyOn(console,'log').mockImplementation(()=>{}),error=vi.spyOn(console,'error').mockImplementation(()=>{})
 const root=mkdtempSync(join(tmpdir(),'ecoai-host-owner-')),lease=createEvaluationHostLease(root)
 const previous={ECOAI_EVALUATION_HOST_ROOT:process.env.ECOAI_EVALUATION_HOST_ROOT,ECOAI_EVALUATION_HOST_TOKEN:process.env.ECOAI_EVALUATION_HOST_TOKEN}
 Object.assign(process.env,lease)
 let ready!:()=>void
 fake.app.whenReady.mockImplementation(()=>kind==='ready-failure'?Promise.reject(new Error('fixture startup failed')):new Promise<void>(resolve=>{ready=resolve}))
 process.argv=['node','fixture-host','unused-output','unused-isolated-profile','deepseek','deepseek-flash']
 try{
  await import('../../scripts/evaluate-current-api.js')
  if(kind==='startup-cancel'){
   await expect.poll(()=>fake.app.setPath.mock.calls.length).toBe(1)
   process.emit('SIGINT','SIGINT');ready()
  }
  await expect.poll(()=>fake.app.exit.mock.calls.length).toBe(1)
  expect(fake.app.exit).toHaveBeenCalledWith(1)
  expect(fake.app.setPath).toHaveBeenCalledWith('userData',root)
  expect(existsSync(root)).toBe(true) // The Node parent owns cleanup after Electron's final writes.
  expect(fake.loadRegistry).not.toHaveBeenCalled()
  // Importing the SDK also initializes signal-exit's process-wide listener. Check our owned callback identity.
  const owned=on.mock.calls.filter(([event,fn])=>event==='SIGINT'&&fn.name==='cancel').map(([,fn])=>fn)
  expect(owned).toHaveLength(1)
  expect(process.listeners('SIGINT')).not.toContain(owned[0])
  for(const listener of before)expect(process.listeners('SIGINT')).toContain(listener)
 }finally{
  process.argv=argv;process.exitCode=exitCode;on.mockRestore();log.mockRestore();error.mockRestore()
  for(const [key,value] of Object.entries(previous))if(value===undefined)delete process.env[key];else process.env[key]=value
  rmSync(root,{recursive:true,force:true})
 }
})
