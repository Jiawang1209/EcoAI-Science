import {afterEach,expect,it,vi} from 'vitest'
import {EventEmitter} from 'node:events'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import type {ChildProcess} from 'node:child_process'
import {trackCliProcess} from '../../../src/runtime/cli/process.js'
import {ClaudeDriver} from '../../../src/runtime/cli/claude.js'
import {CodexDriver} from '../../../src/runtime/cli/codex.js'
import {CliRuntime} from '../../../src/runtime/cli/runtime.js'
import type {AgentEvent} from '../../../src/runtime/types.js'
import {withDeadline} from './cleanup-deadline.js'

afterEach(()=>vi.useRealTimers())

it('a rejected Claude model change keeps the last confirmed model when a later turn retries cleanup',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ecoai-cli-model-retry-')),script=join(dir,'cli.mjs'),events:AgentEvent[]=[]
 writeFileSync(script,`process.stdin.setEncoding('utf8');process.stdin.on('data',()=>{process.stdout.write(JSON.stringify({type:'assistant',message:{content:[{type:'text',text:process.argv.join(' ')}]}})+'\\n');process.stdout.write(JSON.stringify({type:'result',is_error:false})+'\\n')})`)
 const driver=new ClaudeDriver({sessionId:'s',command:process.execPath,args:[script],cwd:dir,emit:event=>events.push(event)})
 try{
  await driver.setModel('old-model')
  const stop=vi.fn<()=>Promise<void>>().mockRejectedValueOnce(new Error('injected drain timeout')).mockResolvedValue(undefined)
  ;(driver as unknown as {stopChild:()=>Promise<void>}).stopChild=stop
  await expect(driver.setModel('new-model')).rejects.toThrow('injected drain timeout')
  await withDeadline(driver.startTurn('after failed model selection'))
  expect(stop).toHaveBeenCalledTimes(2)
  const output=events.filter(event=>event.kind==='output').map(event=>event.data).join('')
  expect(output).toContain('--model old-model');expect(output).not.toContain('--model new-model')
 }finally{try{await withDeadline(driver.close())}finally{rmSync(dir,{recursive:true,force:true})}}
})

it('Codex thread receipts belong only to the current live binding and cannot arrive after stop',async()=>{
 const onThreadId=vi.fn(),rt=new CliRuntime({commandOf:()=>({command:'/not-executed',args:[],family:'codex'}),onThreadId})
 const spec={sessionId:'s',workspace:process.cwd(),sessionDir:'/not-used'}
 const options=()=>((rt as unknown as {sessions:Map<string,{driver:{opts:{onThreadId:(id:string)=>void}}}>}).sessions.get('s')!.driver.opts)
 await rt.start(spec);const old=options();old.onThreadId('first-current')
 await rt.start({...spec,cli:{threadId:'new-thread'}});const current=options()
 old.onThreadId('stale-thread');current.onThreadId('new-current')
 await rt.stop('s');current.onThreadId('after-stop')
 expect(onThreadId.mock.calls).toEqual([['s','first-current'],['s','new-current']])
})

it('input concurrent with a real Claude model replacement uses the newly confirmed model',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ecoai-cli-model-concurrent-')),script=join(dir,'cli.mjs'),events:AgentEvent[]=[]
 writeFileSync(script,`process.stdin.setEncoding('utf8');process.stdin.on('data',()=>{process.stdout.write(JSON.stringify({type:'assistant',message:{content:[{type:'text',text:process.argv.join(' ')}]}})+'\\n');process.stdout.write(JSON.stringify({type:'result',is_error:false,session_id:'t'})+'\\n')})`)
 const rt=new CliRuntime({commandOf:()=>({command:process.execPath,args:[script],family:'claude'})})
 rt.attach('s',event=>events.push(event))
 try{
  await rt.start({sessionId:'s',workspace:dir,sessionDir:dir})
  await rt.setModel('s','external','old-model');rt.write('s','first');await withDeadline(rt.waitForIdle('s'))
  const changing=rt.setModel('s','external','new-model');rt.write('s','concurrent')
  await withDeadline(Promise.all([changing,rt.waitForIdle('s')]))
  const output=events.filter(event=>event.kind==='output').map(event=>event.data)
  expect(output).toHaveLength(2);expect(output[0]).toContain('--model old-model');expect(output[1]).toContain('--model new-model')
  expect(events.filter(event=>event.kind==='model').at(-1)).toMatchObject({model:'new-model'})
 }finally{try{await withDeadline(rt.stop('s'))}finally{rmSync(dir,{recursive:true,force:true})}}
})
function deferred(){let resolve!:()=>void;const promise=new Promise<void>(r=>{resolve=r});return{promise,resolve}}
it('a tracker timeout allows another actual close wait instead of retaining a poisoned rejection',async()=>{
 vi.useFakeTimers()
 // An already-exited fake root has no PID, so this failure test cannot signal any OS process.
 const child=Object.assign(new EventEmitter(),{pid:undefined,exitCode:0,signalCode:null})
 const tracker=trackCliProcess(child as unknown as ChildProcess)
 const first=tracker.stop().then(()=>undefined,error=>error)
 await vi.advanceTimersByTimeAsync(1000);expect(await first).toBeInstanceOf(Error)
 let state='pending'
 const next=tracker.stop().then(()=>{state='closed'},()=>{state='rejected'})
 try{
  await Promise.resolve();await Promise.resolve();expect(state).toBe('pending')
  child.emit('close');await next;expect(state).toBe('closed')
 }finally{child.emit('close');await next}
})

for(const family of ['claude','codex'] as const)it(`${family} retains a failed drain for retry and publishes completion only after it succeeds`,async()=>{
 const events:AgentEvent[]=[],opts={sessionId:'s',command:'/not-executed',args:[],cwd:process.cwd(),emit:(event:AgentEvent)=>events.push(event)}
 const driver=family==='claude'?new ClaudeDriver(opts):new CodexDriver({...opts,onThreadId:()=>{}})
 const close=vi.fn<()=>Promise<void>>().mockRejectedValueOnce(new Error('injected drain failure')).mockResolvedValue(undefined)
 const internal=driver as unknown as {stopChild:()=>Promise<void>;pending?:()=>void;settled?:boolean}
 internal.stopChild=close
 if(family==='claude')internal.pending=()=>{}
 else internal.settled=false
 await expect(driver.close()).rejects.toThrow('injected drain failure')
 expect(events.filter(event=>event.kind==='exited'||event.kind==='idle')).toEqual([])
 await driver.close();expect(close).toHaveBeenCalledTimes(2)
 expect(events.filter(event=>event.kind===(family==='claude'?'exited':'idle'))).toHaveLength(1)
})

async function runtime(family:'claude'|'codex'='codex'){
 const events:AgentEvent[]=[],rt=new CliRuntime({commandOf:()=>({command:'/not-executed',args:[],family})})
 rt.attach('s',event=>events.push(event));await rt.start({sessionId:'s',workspace:process.cwd(),sessionDir:'/not-used'})
 const live=(rt as unknown as {sessions:Map<string,{driver:{close:()=>Promise<void>;abortTurn:()=>Promise<void>|void;startTurn:(text:string)=>Promise<void>;setModel:(model:string)=>Promise<void>}}>}).sessions.get('s')!
 live.driver.startTurn=vi.fn(async()=>{})
 return{rt,events,driver:live.driver}
}
it('repeated stop callers share the real cleanup instead of acknowledging a still-closing session',async()=>{
 const{rt,events,driver}=await runtime(),gate=deferred();driver.close=vi.fn(()=>gate.promise)
 const first=rt.stop('s');let secondDone=false;const second=rt.stop('s').then(()=>{secondDone=true})
 try{await Promise.resolve();await Promise.resolve();expect(secondDone).toBe(false)}
 finally{gate.resolve();await Promise.all([first,second])}
 expect(driver.close).toHaveBeenCalledTimes(1);expect(events.filter(event=>event.kind==='exited')).toHaveLength(1)
})
it('failed stop keeps admission closed and retries its resource cleanup without a false exit receipt',async()=>{
 const{rt,events,driver}=await runtime();driver.close=vi.fn<()=>Promise<void>>().mockRejectedValueOnce(new Error('injected drain failure')).mockResolvedValue(undefined)
 try{
  await expect(rt.stop('s')).rejects.toThrow('injected drain failure')
  expect(events.filter(event=>event.kind==='exited')).toEqual([])
  expect(()=>rt.write('s','must not dispatch')).toThrow('正在停止')
  await rt.stop('s');expect(driver.close).toHaveBeenCalledTimes(2)
  expect(driver.startTurn).not.toHaveBeenCalled();expect(events.filter(event=>event.kind==='exited')).toHaveLength(1)
 }finally{await rt.stop('s')}
})
it('a model result arriving after stop is rejected and cannot publish a stale model selection',async()=>{
 const{rt,events,driver}=await runtime(),gate=deferred();driver.setModel=()=>gate.promise
 const changing=rt.setModel('s','external','new-model').then(()=>undefined,error=>error)
 await rt.stop('s');gate.resolve()
 expect(await changing).toBeInstanceOf(Error)
 expect(events.filter(event=>event.kind==='model')).toEqual([])
})

it('an idle Codex interrupt does not hide the model selection that actually took effect',async()=>{
 const{rt,events,driver}=await runtime(),gate=deferred(),setModel=driver.setModel.bind(driver)
 driver.setModel=async model=>{await setModel(model);await gate.promise}
 const changing=rt.setModel('s','external','new-model').then(()=>undefined,error=>error)
 await rt.abort('s');gate.resolve()
 expect(await changing).toBeUndefined()
 expect(events.filter(event=>event.kind==='model')).toEqual([{kind:'model',sessionId:'s',provider:'external',model:'new-model'}])
 await rt.stop('s')
})

it('a driver exit closes admission and prevents a queued invocation after the old turn settles',async()=>{
 const{rt,driver}=await runtime('claude'),gate=deferred()
 driver.startTurn=vi.fn(()=>gate.promise)
 rt.write('s','first');rt.write('s','queued')
 const idle=rt.waitForIdle('s')
 // Deliver through the same callback the real driver uses, without spawning a failure process.
 const opts=(driver as unknown as {opts:{emit:(event:AgentEvent)=>void}}).opts
 opts.emit({kind:'exited',sessionId:'s',exitCode:1});gate.resolve();await idle
 expect(driver.startTurn).toHaveBeenCalledTimes(1)
 expect(()=>rt.write('s','after exit')).toThrow('未启动')
})

it('a replaced idle driver cannot publish its old exit into the current session binding',async()=>{
 const{rt,events,driver}=await runtime('claude')
 const old=(driver as unknown as {opts:{emit:(event:AgentEvent)=>void}}).opts
 await rt.start({sessionId:'s',workspace:process.cwd(),sessionDir:'/not-used'})
 old.emit({kind:'exited',sessionId:'s',exitCode:1})
 expect(events.filter(event=>event.kind==='exited')).toEqual([])
 await rt.stop('s')
})

it('Claude interruption publishes its ended lifetime even when no turn is pending',async()=>{
 const{rt,events}=await runtime('claude')
 await rt.abort('s')
 expect(events.filter(event=>event.kind==='exited')).toHaveLength(1)
 expect(()=>rt.write('s','after interruption')).toThrow('未启动')
})

it('interrupt drain blocks new admission until completion and then allows a fresh Codex turn',async()=>{
 const{rt,driver}=await runtime(),gate=deferred();driver.abortTurn=()=>gate.promise
 const interrupting=rt.abort('s')
 try{
  expect(()=>rt.write('s','during drain')).toThrow('正在中断')
  await expect(rt.setModel('s','external','during-drain')).rejects.toThrow('正在中断')
 }finally{gate.resolve();await interrupting}
 rt.write('s','fresh turn');await rt.waitForIdle('s')
 expect(driver.startTurn).toHaveBeenCalledExactlyOnceWith('fresh turn')
 await rt.stop('s')
})
