import {beforeEach,expect,it,vi} from 'vitest'
import {mkdtempSync,rmSync} from 'node:fs'
import {spawn,type ChildProcess} from 'node:child_process'
import {once} from 'node:events'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {killOwnedProcessTree} from '../../src/runtime/process-tree.js'
const fake=vi.hoisted(()=>({launch:vi.fn(),close:vi.fn(),feeds:[] as {feed:any;address?:string}[]}))
vi.mock('@playwright/test',()=>({_electron:{launch:fake.launch}}))
vi.mock('node:fs',async original=>{
 const fs=await original<typeof import('node:fs')>();return{...fs,
 readFileSync:((file:any,...args:any[])=>resolve(String(file))===resolve('.env')?'DEEPSEEK_API_KEY=owned-rehearsal-fixture\n':(fs.readFileSync as any)(file,...args)),
 existsSync:(file:any)=>String(file).endsWith('/release/mac-arm64/EcoAI-Science.app/Contents/MacOS/EcoAI-Science')||fs.existsSync(file),
 }
})
vi.mock('../../scripts/fake-release-feed.mjs',async original=>{
 const real=await original<any>();return{...real,startFakeReleaseFeed:(options:any)=>{
  const feed=real.startFakeReleaseFeed(options),record:{feed:any;address?:string}={feed};fake.feeds.push(record);vi.spyOn(feed,'close');void feed.已就绪.then(()=>{record.address=feed.url});return feed
 }}
})
beforeEach(()=>{vi.resetModules();vi.clearAllMocks();fake.feeds=[]})

it.each(['launch','window','ready','close'] as const)('owns and drains the app/feed on %s failure without losing diagnostics',async mode=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-handoff-cleanup-test-'));vi.stubEnv('TMPDIR',root);let child:ChildProcess|undefined,closed:Promise<unknown>|undefined
 const primary=new Error(mode==='launch'?'injected launch failure':mode==='window'?'injected window failure':'injected readiness failure')
 fake.launch.mockImplementation(async()=>{
  if(mode==='launch')throw primary
  child=spawn(process.execPath,['-e',"setInterval(()=>{},1000);console.log('owned-ready')"],{detached:true,stdio:['ignore','pipe','ignore']});closed=once(child,'close');await once(child.stdout!,'data')
  fake.close.mockImplementation(async()=>{if(mode==='close')throw new Error('injected close failure');child!.kill('SIGTERM');await closed})
  return{process:()=>child,close:fake.close,firstWindow:async()=>{if(mode==='window')throw primary;return{locator:()=>({waitFor:async()=>{throw primary}})}}}
 })
 try{
  // @ts-expect-error public JavaScript rehearsal entry
  const error=await import('../../scripts/rehearse-handoff.mjs').then(()=>undefined,e=>e)
  expect(error).toBeDefined();expect(fake.feeds).toHaveLength(1)
  const {feed,address}=fake.feeds[0]!;let refused=false
  try{await(await fetch(address!,{signal:AbortSignal.timeout(500)})).text()}catch{refused=true}
  const alive=!!child&&child.exitCode===null&&child.signalCode===null
  expect({feedCloses:feed.close.mock.calls.length,appCloses:fake.close.mock.calls.length,childAlive:alive,endpointRefused:refused}).toEqual({feedCloses:1,appCloses:mode==='launch'?0:1,childAlive:false,endpointRefused:true})
  if(mode==='close'){expect(error).toBeInstanceOf(AggregateError);expect(error.errors).toContain(primary)}else expect(error).toBe(primary)
 }finally{
  if(child&&child.exitCode===null&&child.signalCode===null){killOwnedProcessTree(child);await closed}
  for(const {feed}of fake.feeds)await feed.close()
  vi.unstubAllEnvs();rmSync(root,{recursive:true,force:true})
 }
},20000)
