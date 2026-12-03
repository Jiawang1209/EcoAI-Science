import {expect,it,vi} from 'vitest'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import Database from 'better-sqlite3'
import {migrate} from '../../src/store/schema.js'
import {SessionStore} from '../../src/store/sessions.js'
import {SessionManager} from '../../src/session/manager.js'
import type {AgentRuntime,SessionSpec} from '../../src/runtime/types.js'

async function fixture(){
 const root=mkdtempSync(join(tmpdir(),'ecoai-rehome-queue-')),db=new Database(':memory:');migrate(db)
 const store=new SessionStore(db),starts:SessionSpec[]=[],stops:string[]=[],gate=Promise.withResolvers<void>()
 let paused:string|undefined
 const runtime:AgentRuntime={start:async spec=>{starts.push(spec);return{sessionId:spec.sessionId,pid:1}},attach:()=>()=>{},write:()=>{},stop:async id=>{stops.push(id);if(paused===id){paused=undefined;await gate.promise}}}
 const registry={agents:{agent:{kind:'native' as const,provider:'fixture-provider',model:'fixture-model',capabilities:['chat' as const]}}}
 const manager=new SessionManager({store,registry,runtimes:{native:runtime,pty:runtime},workspaceRoot:root})
 const workspace=join(root,'old');mkdirSync(workspace)
 const record=await manager.create('agent',workspace)
 mkdirSync(record.sessionDir,{recursive:true});writeFileSync(join(record.sessionDir,'history-canary.jsonl'),'private-history-字节\n')
 const pending:Promise<unknown>[]=[]
 return{root,store,manager,record,starts,stops,gate,pause:(id=record.id)=>{paused=id},track:<T>(p:Promise<T>)=>{pending.push(p);void p.catch(()=>{});return p},close:async()=>{gate.resolve();await Promise.allSettled(pending);await manager.stopAll();db.close();rmSync(root,{recursive:true,force:true})}}
}
it('serializes three moves using the latest source and preserves the real history bytes',async()=>{
 const f=await fixture(),dest=['one','two','three'].map(n=>join(f.root,n));dest.forEach(p=>mkdirSync(p))
 try{
  f.pause();const first=f.track(f.manager.rehome(f.record.id,dest[0]!));await vi.waitFor(()=>expect(f.stops).toHaveLength(1))
  const second=f.track(f.manager.rehome(f.record.id,dest[1]!)),third=f.track(f.manager.rehome(f.record.id,dest[2]!))
  await new Promise(resolve=>setTimeout(resolve,20));expect(f.starts).toHaveLength(1);expect(f.stops).toHaveLength(1)
  f.gate.resolve();const records=await Promise.all([first,second,third])
  expect(records.map(r=>r.workspace)).toEqual(dest)
  expect(f.starts.map(s=>s.workspace)).toEqual([f.record.workspace,...dest])
  const saved=f.store.get(f.record.id)!
  expect(saved.workspace).toBe(dest[2]);expect(readFileSync(join(saved.sessionDir,'history-canary.jsonl'),'utf8')).toBe('private-history-字节\n')
  expect(existsSync(f.record.sessionDir)).toBe(false)
  expect(existsSync(join(dest[0]!,'.dawn/sessions',f.record.id))).toBe(false)
  expect(existsSync(join(dest[1]!,'.dawn/sessions',f.record.id))).toBe(false)
  // A settled tail must not keep a later legitimate request locked out.
  await f.manager.rehome(f.record.id,dest[0]!);expect(readFileSync(join(f.store.get(f.record.id)!.sessionDir,'history-canary.jsonl'),'utf8')).toBe('private-history-字节\n')
 }finally{await f.close()}
})
it('a failed move does not poison the next queued move',async()=>{
 const f=await fixture(),blocked=join(f.root,'blocked'),valid=join(f.root,'valid');writeFileSync(blocked,'a file');mkdirSync(valid)
 try{
  f.pause();const first=f.track(f.manager.rehome(f.record.id,blocked));await vi.waitFor(()=>expect(f.stops).toHaveLength(1))
  const second=f.track(f.manager.rehome(f.record.id,valid));await new Promise(resolve=>setTimeout(resolve,20));expect(f.starts).toHaveLength(1)
  f.gate.resolve();await expect(first).rejects.toThrow();expect((await second).workspace).toBe(valid)
  expect(readFileSync(join(f.store.get(f.record.id)!.sessionDir,'history-canary.jsonl'),'utf8')).toBe('private-history-字节\n')
 }finally{await f.close()}
})
it('a blocked move does not serialize unrelated sessions',async()=>{
 const f=await fixture(),destA=join(f.root,'A'),destB=join(f.root,'B');mkdirSync(destA);mkdirSync(destB)
 try{
  const other=await f.manager.create('agent',f.record.workspace);mkdirSync(other.sessionDir,{recursive:true});writeFileSync(join(other.sessionDir,'other-history'),'other')
  f.pause();const first=f.track(f.manager.rehome(f.record.id,destA));await vi.waitFor(()=>expect(f.stops).toHaveLength(1))
  const moved=await f.manager.rehome(other.id,destB)
  expect(moved.workspace).toBe(destB);expect(readFileSync(join(moved.sessionDir,'other-history'),'utf8')).toBe('other')
  f.gate.resolve();await first
 }finally{await f.close()}
})
it('shutdown cancels queued and stop-waiting moves before any directory mutation',async()=>{
 const f=await fixture(),destA=join(f.root,'A'),destB=join(f.root,'B');mkdirSync(destA);mkdirSync(destB)
 try{
  f.pause();const first=f.track(f.manager.rehome(f.record.id,destA));await vi.waitFor(()=>expect(f.stops).toHaveLength(1))
  const second=f.track(f.manager.rehome(f.record.id,destB));await f.manager.stopAll({closeAdmission:true})
  f.gate.resolve();await expect(first).rejects.toThrow();await expect(second).rejects.toThrow()
  await expect(f.manager.rehome(f.record.id,destA)).rejects.toThrow()
  expect(f.store.get(f.record.id)!.workspace).toBe(f.record.workspace)
  expect(readFileSync(join(f.record.sessionDir,'history-canary.jsonl'),'utf8')).toBe('private-history-字节\n')
  expect(existsSync(join(destA,'.dawn/sessions',f.record.id))).toBe(false);expect(existsSync(join(destB,'.dawn/sessions',f.record.id))).toBe(false)
 }finally{await f.close()}
})
