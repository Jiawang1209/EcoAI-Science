import {expect,it,vi} from 'vitest'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import Database from 'better-sqlite3'
import {SessionManager as PiSessions} from '@earendil-works/pi-coding-agent'
import {migrate} from '../../src/store/schema.js'
import {SessionStore} from '../../src/store/sessions.js'
import {SessionManager} from '../../src/session/manager.js'
import {FakeRuntime} from '../../src/runtime/fake.js'
import {写一段pi记录} from '../helpers/pi-record.js'

for(const mode of ['selected-only','default-only','no-history']as const)it(`fork credential route: ${mode}`,async()=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-fork-credentials-')),db=new Database(':memory:');migrate(db)
 const store=new SessionStore(db),runtime=new FakeRuntime(),registry={agents:{base:{kind:'native' as const,provider:'deepseek',model:'deepseek-flash',capabilities:['chat' as const]}}}
 const options={store,registry,runtimes:{native:runtime,pty:runtime},workspaceRoot:root}
 const first=new SessionManager(options);let manager:SessionManager|undefined
 try{
  const source=await first.create('base',root);await first.stop(source.id)
  const file=mode==='no-history'?undefined:写一段pi记录(source.sessionDir,[{who:'user',text:'preserve source history'},{who:'agent',text:'source reply'}],{cwd:root})
  if(file)PiSessions.open(file).appendModelChange('groq','groq-mock')
  const original=file?readFileSync(file):undefined,checked:string[]=[]
  const start=vi.spyOn(runtime,'start')
  manager=new SessionManager({...options,hasCredential:provider=>{checked.push(provider);return provider===(mode==='selected-only'?'groq':'deepseek')}})
  const pending=manager.create('base',root,{contextFromSessionId:source.id})
  if(mode==='default-only'){
   await expect(pending).rejects.toThrow('provider "groq"')
   expect(start).not.toHaveBeenCalled()
   expect(store.list().find(s=>s.id!==source.id)).toMatchObject({state:'exited',exitCode:-1})
  }else{
   const child=await pending
   expect(child.id).not.toBe(source.id)
   expect(start).toHaveBeenCalledTimes(1)
   expect(start.mock.calls[0]![0].native).toEqual(mode==='no-history'?{provider:'deepseek',model:'deepseek-flash'}:{provider:'groq',model:'groq-mock'})
   expect(start.mock.calls[0]![0].forkFrom).toBe(file)
  }
  expect(checked).toEqual([mode==='no-history'?'deepseek':'groq'])
  if(file)expect(readFileSync(file)).toEqual(original)
 }finally{await manager?.stopAll();await first.stopAll();db.close();rmSync(root,{recursive:true,force:true})}
})
