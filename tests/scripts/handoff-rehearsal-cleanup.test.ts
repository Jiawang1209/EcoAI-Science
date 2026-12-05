import {beforeEach,expect,it,vi} from 'vitest'
import {mkdtempSync,rmSync} from 'node:fs'
import {spawn,type ChildProcess} from 'node:child_process'
import {once} from 'node:events'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {killOwnedProcessTree} from '../../src/runtime/process-tree.js'
const fake=vi.hoisted(()=>({launch:vi.fn(),close:vi.fn(),psFail:false,psFailed:false,feeds:[] as {feed:any;address?:string}[]}))
vi.mock('node:child_process',async original=>{
 const real=await original<typeof import('node:child_process')>();return{...real,execFileSync:((file:any,args:any,...rest:any[])=>{
  if(fake.psFail&&!fake.psFailed&&args.includes('pid=,ppid=,lstart=')){fake.psFailed=true;throw new Error('injected transient ps failure')}
  return(real.execFileSync as any)(file,args,...rest)
 })}
})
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
beforeEach(()=>{vi.resetModules();vi.clearAllMocks();fake.feeds=[];fake.psFail=false;fake.psFailed=false})

it.each(['launch','window','ready','close','orphan','orphan-group','late-orphan','ps-flap','timeout'] as const)('owns and drains the app/feed on %s failure without losing diagnostics',async mode=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-handoff-cleanup-test-'));vi.stubEnv('TMPDIR',root);let child:ChildProcess|undefined,closed:Promise<unknown>|undefined
 const primary=new Error(mode==='launch'?'injected launch failure':mode==='window'?'injected window failure':'injected readiness failure')
 let descendant:number|undefined
 const alive=(pid:number|undefined)=>{if(!pid)return false;try{process.kill(pid,0);return true}catch{return false}}
 const unrelated=spawn(process.execPath,['-e',"setInterval(()=>{},1000);console.log('unrelated-ready')"],{detached:true,stdio:['ignore','pipe','ignore']});const unrelatedClosed=once(unrelated,'close');await once(unrelated.stdout!,'data')
 fake.launch.mockImplementation(async()=>{
  if(mode==='launch')throw primary
  const orphan=mode.includes('orphan')||mode==='ps-flap'
  const job=`const{spawn}=require('node:child_process');const job=spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{detached:${mode!=='orphan-group'},stdio:${mode!=='orphan-group'?"'ignore'":"'inherit'"}});job.unref();console.log(job.pid);`
  const script=mode==='late-orphan'?`console.log('root-ready');process.on('SIGUSR1',()=>{${job}});setInterval(()=>{},1000)`:orphan?`${job}setInterval(()=>{},1000)`:"setInterval(()=>{},1000);console.log('owned-ready')"
  child=spawn(process.execPath,['-e',script],{detached:true,stdio:['ignore','pipe','ignore']});closed=once(child,'close');const [ready]=await once(child.stdout!,'data');if(orphan&&mode!=='late-orphan')descendant=Number(String(ready).trim())
  fake.close.mockImplementation(async()=>{if(mode==='close')throw new Error('injected close failure');if(mode==='timeout')return new Promise(()=>{});child!.kill('SIGTERM');await closed;if(mode==='ps-flap')fake.psFail=true})
  return{process:()=>{if(mode==='late-orphan'&&(child?.exitCode!==null||child?.signalCode!==null))throw new Error('closed app process handle unavailable');return child},close:fake.close,firstWindow:async()=>{if(mode==='window')throw primary;return{locator:()=>({waitFor:async()=>{
   if(mode==='late-orphan'){
    const born=once(child!.stdout!,'data');child!.kill('SIGUSR1');const [pid]=await born;descendant=Number(String(pid).trim())
    // Witness the newly created detached job during the active rehearsal, then lose its parent before cleanup begins.
    await new Promise(resolve=>setTimeout(resolve,150));child!.kill('SIGTERM');await closed
   }
   throw primary
  }})}}}
 })
 try{
  // @ts-expect-error public JavaScript rehearsal entry
  const error=await import('../../scripts/rehearse-handoff.mjs').then(()=>undefined,e=>e)
  expect(error).toBeDefined();expect(fake.feeds).toHaveLength(1)
  const {feed,address}=fake.feeds[0]!;let refused=false
  try{await(await fetch(address!,{signal:AbortSignal.timeout(500)})).text()}catch{refused=true}
  const childAlive=!!child&&child.exitCode===null&&child.signalCode===null
  expect({feedCloses:feed.close.mock.calls.length,appCloses:fake.close.mock.calls.length,childAlive,descendantAlive:alive(descendant),endpointRefused:refused}).toEqual({feedCloses:1,appCloses:mode==='launch'?0:1,childAlive:false,descendantAlive:false,endpointRefused:true})
  expect(alive(unrelated.pid)).toBe(true)
  if(['close','orphan','orphan-group','late-orphan','ps-flap','timeout'].includes(mode)){expect(error).toBeInstanceOf(AggregateError);expect(error.errors).toContain(primary);expect(error.errors).toHaveLength(2)}else expect(error).toBe(primary)
 }finally{
  if(child&&child.exitCode===null&&child.signalCode===null){killOwnedProcessTree(child);await closed}
  if(alive(descendant)){try{process.kill(descendant!,'SIGKILL')}catch{};await expect.poll(()=>alive(descendant)).toBe(false)}
  unrelated.kill('SIGTERM');await unrelatedClosed
  for(const {feed}of fake.feeds)await feed.close()
  vi.unstubAllEnvs();rmSync(root,{recursive:true,force:true})
 }
},20000)
