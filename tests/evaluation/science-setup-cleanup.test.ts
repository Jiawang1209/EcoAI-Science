import {expect,it,vi,beforeEach} from 'vitest'
import {existsSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const fake=vi.hoisted(()=>({roots:[] as string[],close:vi.fn(async()=>{})}))
vi.mock('node:fs',async original=>{
 const fs=await original<typeof import('node:fs')>()
 return{...fs,mkdtempSync:(prefix:string)=>{const root=fs.mkdtempSync(prefix);fake.roots.push(root);return root}}
})
vi.mock('../../scripts/mock-inference-server.mjs',async original=>({
 ...await original<object>(),startMockInferenceServer:async()=>({url:'http://127.0.0.1:1',requests:[],close:fake.close}),
}))
vi.mock('../../src/artifacts/task-versions.js',async original=>({
 ...await original<object>(),captureFileVersions:async()=>{throw new Error('injected capture failure')},
}))
vi.mock('../../src/runtime/native.js',()=>({NativeRuntime:class{constructor(){throw new Error('injected runtime construction failure')}}}))
import {runScienceBaseline} from '../../scripts/evaluate-science-pipeline.js'
import {runScienceParallel} from '../../scripts/evaluate-science-parallel.js'
import {sharedTaskOutputLocks} from '../../src/bot/output-locks.js'
beforeEach(()=>{fake.close.mockClear();fake.roots=[]})
it('closes the acquired listener and private root when baseline setup fails before executor admission',async()=>{
 const out=mkdtempSync(join(tmpdir(),'ecoai-setup-report-'));fake.roots=[]
 try{
  await expect(runScienceBaseline(out)).rejects.toThrow('injected capture failure')
  expect(fake.close).toHaveBeenCalledOnce()
  expect(fake.roots.length).toBeGreaterThan(0)
  expect(fake.roots.every(root=>!existsSync(root))).toBe(true)
 }finally{rmSync(out,{recursive:true,force:true})}
})
it('restores the shared lock observer as well as the listener when parallel setup fails',async()=>{
 const out=mkdtempSync(join(tmpdir(),'ecoai-setup-report-'));fake.roots=[]
 const acquire=sharedTaskOutputLocks.acquire
 try{
  await expect(runScienceParallel(out)).rejects.toThrow('injected runtime construction failure')
  expect(sharedTaskOutputLocks.acquire).toBe(acquire)
  expect(fake.close).toHaveBeenCalledOnce()
  expect(fake.roots.every(root=>!existsSync(root))).toBe(true)
 }finally{rmSync(out,{recursive:true,force:true})}
})
