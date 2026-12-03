import {mkdirSync,readFileSync,existsSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import type {Page,TestInfo} from '@playwright/test'
import {test,expect,等进了对话,用某个agent开一段,type DawnFixture} from './fixtures.js'
import {withDeadline} from '../tests/runtime/cli/cleanup-deadline.js'

type Entry={kind:'start'|'done';text:string;pid:number;job?:number;overlap?:boolean;argv?:string[]}
type Dispatch={text:string;pid:number}
const owned=new Map<string,Set<number>>()
const alive=(pid:number)=>{try{process.kill(pid,0);return true}catch{return false}}
function log<T>(root:string,file:string):T[]{return existsSync(join(root,file))?readFileSync(join(root,file),'utf8').trim().split('\n').filter(Boolean).map(line=>JSON.parse(line)):[]}
function entries(root:string):Entry[]{
 const rows=log<Entry>(root,'events.jsonl'),pids=owned.get(root)??new Set<number>();owned.set(root,pids)
 for(const row of rows){pids.add(row.pid);if(row.job)pids.add(row.job)}
 return rows
}
const dispatches=(root:string)=>log<Dispatch>(root,'dispatch.jsonl')
async function invoke(page:Page,op:string,request:unknown){
 return page.evaluate(async({op,request})=>{
  const reply=await window.dawn!.invoke(op,request as never) as {ok:boolean;error?:unknown;data?:unknown}
  if(!reply.ok)throw new Error(JSON.stringify(reply))
  return reply.data
 },{op,request})
}
async function start(dawn:DawnFixture,family:string){
 const root=join(dawn.dir,'cli-lifecycle');mkdirSync(root)
 await dawn.app.evaluate((_electron,{root,command,family})=>{
  process.env.ECOAI_CLI_LIFECYCLE_ROOT=root
  // Observe synchronous *actual* spawn/stdin calls in this private application process.
  // Child startup speed cannot conceal an eager second dispatch behind a released gate.
  const cp=process.getBuiltinModule('child_process') as any,fs=process.getBuiltinModule('fs')!
  const original=cp.spawn
  cp.spawn=function(...args:any[]){
   const child=Reflect.apply(original,this,args) as import('node:child_process').ChildProcessWithoutNullStreams
   if(args[0]===command){
    const record=(text:string)=>fs.appendFileSync(`${root}/dispatch.jsonl`,JSON.stringify({text,pid:child.pid})+'\n')
    if(family==='codex')record(args[1].at(-1))
    else{
     const write=child.stdin.write
     child.stdin.write=function(...data:any[]){
      const line=String(data[0]);if(line.trim())record(JSON.parse(line).message.content)
      return Reflect.apply(write,this,data)
     }
    }
   }
   return child
  }
  const modules=process.getBuiltinModule('module')!
  modules.syncBuiltinESMExports()
  ;(globalThis as any).__ecoaiRestoreCLISpawn=()=>{cp.spawn=original;modules.syncBuiltinESMExports()}
 },{root,command:resolve(import.meta.dirname,`fixtures/cli-lifecycle/${family}`),family})
 await 用某个agent开一段(dawn.page,new RegExp(family));await 等进了对话(dawn.page)
 // A single open conversation has no tab strip. Read its actual protocol identity.
 const sessions=await invoke(dawn.page,'listTemporarySessions',{}) as {sessionId:string;agentId:string}[]
 const sessionId=sessions.find(session=>session.agentId===family)?.sessionId
 if(!sessionId)throw new Error('Missing current CLI task')
 return{root,sessionId}
}
async function say(page:Page,text:string){await page.getByPlaceholder(/输入问题/).fill(text);await page.getByRole('button',{name:'发送',exact:true}).click()}
async function receipt(dawn:DawnFixture,root:string,info:TestInfo){
 writeFileSync(info.outputPath('owned-cli-processes.json'),JSON.stringify(entries(root),null,2))
 writeFileSync(info.outputPath('actual-driver-dispatches.json'),JSON.stringify(dispatches(root),null,2))
 await dawn.page.screenshot({path:info.outputPath('cli-lifecycle.png')})
}
async function cleanup(dawn:DawnFixture,root:string,sessionId:string){
 // Rescue only PIDs recorded by this private fixture if an assertion or application stop failed.
 try{await withDeadline(invoke(dawn.page,'stopSession',{sessionId}),2000)}finally{
  // A truncated late log cannot prevent rescue of the already observed private PID set.
  try{entries(root)}catch{}
  try{for(const row of dispatches(root))owned.get(root)?.add(row.pid)}catch{}
  for(const pid of [...(owned.get(root)??[])].reverse())try{process.kill(pid,'SIGKILL')}catch{}
  owned.delete(root)
  await withDeadline(dawn.app.evaluate(()=>{(globalThis as any).__ecoaiRestoreCLISpawn?.()}),1000)
 }
}

for(const family of ['claude','codex'] as const)test.describe(`${family} lifecycle through built Electron`,()=>{
 const command=resolve(import.meta.dirname,`fixtures/cli-lifecycle/${family}`)
 test.use({dawnOptions:{providersYaml:`agents:\n  ${family}:\n    kind: cli\n    command: "${command}"\n    args: []\n    model: old-model\n    models: [old-model, new-model]\n    capabilities: [chat, exec]\n`,gitInit:true}})

 test('rapid follow-up waits for the actual first result and model replacement drains old resources',async({dawn},info)=>{
  const{root,sessionId}=await start(dawn,family),{page}=dawn
  try{
   await say(page,'gate-one');await expect.poll(()=>entries(root).filter(e=>e.kind==='start').length).toBe(1)
   await invoke(page,'writeToSession',{sessionId,data:'two',as:'user'})
   expect(dispatches(root).map(e=>e.text)).toEqual(['gate-one'])
   writeFileSync(join(root,'release'),'go')
   await expect(page.getByText(`lifecycle ${family}: gate-one`,{exact:false})).toBeVisible()
   await expect(page.getByText(`lifecycle ${family}: two`,{exact:false})).toBeVisible()
   const starts=entries(root).filter(e=>e.kind==='start')
   expect(starts.map(e=>e.text)).toEqual(['gate-one','two']);expect(starts.every(e=>!e.overlap)).toBe(true)
   const oldPids=starts.flatMap(e=>[e.pid,e.job!])
   if(family==='claude')expect(oldPids.every(alive)).toBe(true)
   await page.locator('.model-pill .model-trigger').click();await page.getByRole('menuitem',{name:/new-model/}).click()
   await expect(page.locator('.model-pill .model-trigger')).toContainText('new-model')
   await expect.poll(()=>oldPids.some(alive)).toBe(false)
   await say(page,'model-check');await expect(page.getByText(`lifecycle ${family}: model-check`,{exact:false})).toBeVisible()
   const last=entries(root).filter(e=>e.kind==='start').at(-1)!
   expect(last.argv).toEqual(expect.arrayContaining(['--model','new-model']))
   if(family==='codex')expect(last.argv).toEqual(expect.arrayContaining(['resume','lifecycle-codex']))
   else expect(last.argv).toEqual(expect.arrayContaining(['--resume','lifecycle-claude']))
   await receipt(dawn,root,info)
  }finally{await cleanup(dawn,root,sessionId)}
 })

 test('stop revokes queued work and returns only after the owned tree and pipes close',async({dawn},info)=>{
  const{root,sessionId}=await start(dawn,family)
  try{
   await say(dawn.page,'hang');await expect.poll(()=>entries(root).length).toBe(1)
   await invoke(dawn.page,'writeToSession',{sessionId,data:'must-not-dispatch',as:'user'})
   await invoke(dawn.page,'stopSession',{sessionId})
   expect(entries(root).some(e=>alive(e.pid)||!!e.job&&alive(e.job))).toBe(false)
   // Watch the latest dispatch log after return too, rather than polling a stale PID snapshot.
   await dawn.page.waitForTimeout(150)
   expect(entries(root).map(e=>e.text)).toEqual(['hang'])
   expect(dispatches(root).map(e=>e.text)).toEqual(['hang'])
   await receipt(dawn,root,info)
  }finally{await cleanup(dawn,root,sessionId)}
 })

 test('interrupt drains the active tree, discards queued work and respects family lifetime',async({dawn},info)=>{
  const{root,sessionId}=await start(dawn,family)
  try{
   await say(dawn.page,'hang');await expect.poll(()=>entries(root).length).toBe(1)
   await invoke(dawn.page,'writeToSession',{sessionId,data:'must-not-dispatch',as:'user'})
   await invoke(dawn.page,'abortSession',{sessionId})
   expect(entries(root).some(e=>alive(e.pid)||!!e.job&&alive(e.job))).toBe(false)
   await dawn.page.waitForTimeout(150)
   expect(entries(root).map(e=>e.text)).toEqual(['hang'])
   expect(dispatches(root).map(e=>e.text)).toEqual(['hang'])
   if(family==='codex'){
    // Interrupt ends only a Codex turn; a later explicit message is still admitted.
    // Remove fixture-only active state left by the deliberately killed first turn.
    const {rmSync}=await import('node:fs');rmSync(join(root,'active'),{force:true})
    await say(dawn.page,'fresh');await expect(dawn.page.getByText('lifecycle codex: fresh',{exact:false})).toBeVisible()
    expect(entries(root).filter(e=>e.kind==='start').map(e=>e.text)).toEqual(['hang','fresh'])
   }else{
    const result=await dawn.page.evaluate(async sessionId=>window.dawn!.invoke('writeToSession',{sessionId,data:'after-ended-claude',as:'user'}),sessionId) as {ok:boolean}
    expect(result.ok).toBe(false);expect(entries(root).map(e=>e.text)).toEqual(['hang'])
   }
   await receipt(dawn,root,info)
  }finally{await cleanup(dawn,root,sessionId)}
 })
})
