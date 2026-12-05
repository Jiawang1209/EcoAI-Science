import {expect,it,vi} from 'vitest'
import {mkdtempSync,mkdirSync,readdirSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import Database from 'better-sqlite3'
import {SessionManager as PiSessions} from '@earendil-works/pi-coding-agent'
import {migrate} from '../../src/store/schema.js'
import {SessionStore} from '../../src/store/sessions.js'
import {TaskStore} from '../../src/store/tasks.js'
import {SessionManager} from '../../src/session/manager.js'
import {FakeRuntime} from '../../src/runtime/fake.js'
import {写一段pi记录} from '../helpers/pi-record.js'

const registry={agents:{chat:{kind:'native' as const,provider:'deepseek',model:'deepseek-flash',capabilities:['chat' as const]}}}
function fixture(){
 const root=mkdtempSync(join(tmpdir(),'ecoai-admission-')),workspace=join(root,'workspace'),file=join(root,'owned.sqlite');mkdirSync(workspace)
 let db=new Database(file);migrate(db)
 const store=new SessionStore(db),runtime=new FakeRuntime(),opts={store,registry,runtimes:{native:runtime,pty:runtime},workspaceRoot:root}
 const manager=new SessionManager({...opts,hasCredential:()=>false})
 return{root,workspace,store,runtime,opts,manager,reopen(){db.close();db=new Database(file);migrate(db);return{tasks:new TaskStore(db),sessions:new SessionStore(db)}},async close(){await manager.stopAll();db.close();rmSync(root,{recursive:true,force:true})}}
}
it('refuses missing credentials before workspace bootstrap or session persistence',async()=>{
 const f=fixture(),start=vi.spyOn(f.runtime,'start'),before=readdirSync(f.workspace,{recursive:true})
 try{
  await expect(f.manager.create('chat',f.workspace)).rejects.toThrow('provider "deepseek" 未配置凭证')
  expect(start).not.toHaveBeenCalled();expect(readdirSync(f.workspace,{recursive:true})).toEqual(before);expect(f.store.list()).toEqual([])
 }finally{await f.close()}
})
it.each(['plain','fork']as const)('a denied %s admission cannot be migrated into a ghost task after closing and reopening SQLite',async mode=>{
 const f=fixture(),seed=new SessionManager(f.opts);let sourceId:string|undefined,original:Buffer|undefined,sourceFile:string|undefined
 try{
  if(mode==='fork'){
   const source=await seed.create('chat',f.workspace);await seed.stop(source.id);sourceId=source.id
   sourceFile=写一段pi记录(source.sessionDir,[{who:'user',text:'keep original history'},{who:'agent',text:'source reply'}],{cwd:f.workspace});PiSessions.open(sourceFile).appendModelChange('groq','selected-model');original=readFileSync(sourceFile)
  }
  const start=vi.spyOn(f.runtime,'start')
  await expect(f.manager.create('chat',f.workspace,sourceId?{contextFromSessionId:sourceId}:{})).rejects.toThrow(`provider "${sourceId?'groq':'deepseek'}" 未配置凭证`)
  expect(start).not.toHaveBeenCalled();await f.manager.stopAll();await seed.stopAll()
  const restored=f.reopen();expect(restored.sessions.list().map(s=>s.id)).toEqual(sourceId?[sourceId]:[])
  expect(restored.tasks.list().map(t=>t.sessionId)).toEqual(sourceId?[sourceId]:[])
  if(sourceFile)expect(readFileSync(sourceFile)).toEqual(original)
 }finally{await seed.stopAll();await f.close()}
})
it('an admitted session still persists and is migrated exactly once',async()=>{
 const f=fixture(),manager=new SessionManager({...f.opts,hasCredential:()=>true})
 try{
  const session=await manager.create('chat',f.workspace);await manager.stopAll()
  const restored=f.reopen();expect(restored.sessions.list()).toHaveLength(1);expect(restored.tasks.list().map(t=>t.sessionId)).toEqual([session.id])
 }finally{await manager.stopAll();await f.close()}
})
it('an actual runtime startup failure after admission retains its failed attempt record',async()=>{
 const f=fixture(),manager=new SessionManager({...f.opts,hasCredential:()=>true});vi.spyOn(f.runtime,'start').mockRejectedValueOnce(new Error('owned runtime startup failure'))
 try{await expect(manager.create('chat',f.workspace)).rejects.toThrow('owned runtime startup failure');expect(f.store.list()).toEqual([expect.objectContaining({state:'exited',exitCode:-1})])}
 finally{await manager.stopAll();await f.close()}
})
