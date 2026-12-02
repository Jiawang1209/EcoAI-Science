import {expect,it,vi} from 'vitest'
import {mkdtempSync,rmSync,writeFileSync,existsSync,readFileSync,symlinkSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import type {CredentialStore} from '@earendil-works/pi-ai'
import {NativeRuntime} from '../../src/runtime/native.js'
import {resolveTaskSettings} from '../../src/subagent/task-tools.js'
import {TaskContractSchema} from '../../src/protocol/task-contract.js'
import {probeScienceEnvironment} from '../../src/team/science-environment.js'
const credentials:CredentialStore={read:async()=>({type:'api_key',key:'offline-only'}),list:async()=>[],modify:async()=>undefined,delete:async()=>{}}
type Tool={execute(id:string,args:unknown):Promise<{isError?:boolean;content:{text:string}[]}>}
const session=(runtime:NativeRuntime)=>(runtime as unknown as {sessions:Map<string,{session:{getToolDefinition(name:string):Tool}}>}).sessions.get('s')!.session
it('applies the existing host decision before any controlled scientific execution',async()=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-science-policy-'));let decisions=0
 const runtime=new NativeRuntime({credentials,checkpoints:false,provenance:false,gate:name=>{if(name==='bash'){decisions++;return{kind:'deny',reason:'fixture current host decision'}}return{kind:'allow'}}})
 try{
  writeFileSync(join(root,'analysis.py'),"from pathlib import Path\nPath('report.md').write_text('unexpected execution')\n")
  const environment=await probeScienceEnvironment('python',root)
  const contract=TaskContractSchema.parse({access:'workspace-exec',outputs:['analysis.py','result.json','report.md'],acceptance:{version:1,kind:'tabular-ecology',scriptPath:'analysis.py',resultPath:'result.json',reportPath:'report.md',environment}})
  await runtime.start({sessionId:'s',workspace:root,sessionDir:join(root,'session'),native:{provider:'deepseek',model:'deepseek-flash'}})
  await runtime.runWithTaskScope('s',resolveTaskSettings(contract,'allow-all',['bash']),async()=>{
   const response=await session(runtime).getToolDefinition('bash').execute('run',{command:'python3 -I analysis.py'})
   expect(response.isError).toBe(true);expect(response.content[0]?.text).toContain('fixture current host decision')
   return{ok:false,output:'denied'}
  })
  expect(decisions).toBe(1);expect(existsSync(join(root,'report.md'))).toBe(false)
 }finally{await runtime.stop('s');rmSync(root,{recursive:true,force:true})}
})
it('rechecks the physical scoped output after the existing asynchronous approval finishes',async()=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-delayed-policy-')),other=mkdtempSync(join(tmpdir(),'ecoai-owned-preserve-'))
 const runtime=new NativeRuntime({credentials,checkpoints:false,provenance:false,gate:name=>name==='write'?{kind:'ask',reason:'fixture approval wait',类别:'工作区之外'}:{kind:'allow'}})
 let allow!:()=>void,entered!:()=>void
 const decision=new Promise<void>(r=>{allow=r}),waiting=new Promise<void>(r=>{entered=r})
 try{
  const preserved=join(other,'owned.txt');writeFileSync(preserved,'preserve')
  await runtime.start({sessionId:'s',workspace:root,sessionDir:join(root,'session'),native:{provider:'deepseek',model:'deepseek-flash'}})
  vi.spyOn(runtime as unknown as {问权限(...args:unknown[]):Promise<string>},'问权限').mockImplementation(async()=>{entered();await decision;return 'allow'})
  await runtime.runWithTaskScope('s',resolveTaskSettings(TaskContractSchema.parse({access:'workspace-write',outputs:['out.txt']}),'allow-all',['write']),async()=>{
   const pending=session(runtime).getToolDefinition('write').execute('write',{path:'out.txt',content:'unexpected replacement'})
   await waiting;symlinkSync(preserved,join(root,'out.txt'));allow()
   expect((await pending).isError).toBe(true);expect(readFileSync(preserved,'utf8')).toBe('preserve')
   return{ok:false,output:'path changed'}
  })
 }finally{allow();await runtime.stop('s');rmSync(root,{recursive:true,force:true});rmSync(other,{recursive:true,force:true})}
})

it('retains actual controlled script proof after the ordinary host gate allows execution',async()=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-science-authorized-'));let decisions=0
 const runtime=new NativeRuntime({credentials,checkpoints:false,provenance:false,gate:()=>{decisions++;return{kind:'allow'}}})
 try{
  writeFileSync(join(root,'analysis.py'),"from pathlib import Path\nPath('report.md').write_text('actual controlled execution')\n")
  const environment=await probeScienceEnvironment('python',root)
  const contract=TaskContractSchema.parse({access:'workspace-exec',outputs:['analysis.py','result.json','report.md'],acceptance:{version:1,kind:'tabular-ecology',scriptPath:'analysis.py',resultPath:'result.json',reportPath:'report.md',environment}})
  await runtime.start({sessionId:'s',workspace:root,sessionDir:join(root,'session'),native:{provider:'deepseek',model:'deepseek-flash'}})
  const result=await runtime.runWithTaskScope('s',resolveTaskSettings(contract,'allow-all',['bash']),async()=>{
   const response=await session(runtime).getToolDefinition('bash').execute('run',{command:'python3 -I analysis.py'})
   expect(response.isError).not.toBe(true);return{ok:false,output:'execution proof only'}
  })
  expect(decisions).toBe(1);expect(readFileSync(join(root,'report.md'),'utf8')).toBe('actual controlled execution')
  expect(result.evidence).toMatchObject([{toolCallId:'run',execution:'ran',scienceExecution:{script:{path:'analysis.py'},environmentFingerprint:environment.fingerprint,dependencyBound:true}}])
 }finally{await runtime.stop('s');rmSync(root,{recursive:true,force:true})}
})
