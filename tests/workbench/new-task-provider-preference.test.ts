import {afterEach,expect,it,vi} from 'vitest'
import Database from 'better-sqlite3'
import {migrate} from '../../src/store/schema.js'
import {SettingsStore} from '../../src/store/settings.js'
import {createWorkbenchBackend,type WorkbenchBackendOptions} from '../../src/workbench/backend.js'
const cleanups:(()=>void)[]=[]
afterEach(()=>{vi.restoreAllMocks();for(const clean of cleanups.splice(0))clean()})
function fixture(options:{declared?:boolean;ask?:WorkbenchBackendOptions['askOnce'];available?: (provider:string)=>Promise<string[]>;setModel?: (id:string,provider:string,model:string)=>Promise<void>}={}){
 const db=new Database(':memory:');migrate(db);cleanups.push(()=>db.close());const settings=new SettingsStore(db)
 const keys=new Map([['alpha','fixture-alpha'],['beta','fixture-beta']]),routes=new Map([['owner',{provider:'alpha',model:'a'}],['other',{provider:'beta',model:'b'}]])
 const registry:WorkbenchBackendOptions['registry']={agents:options.declared?{manual:{kind:'native',provider:'alpha',model:'a',capabilities:['chat']}}:{}}
 const credentials={get:(id:string)=>keys.get(id),set:(id:string,key:string)=>{keys.set(id,key)},delete:(id:string)=>{keys.delete(id)},configured:()=>[...keys.keys()],isEncrypted:()=>true}
 const make=()=>createWorkbenchBackend({projects:{} as never,projectStore:{} as never,runs:{} as never,sessions:{setModel:options.setModel??(async(id:string,provider:string,model:string)=>{routes.set(id,{provider,model})})} as never,registry,settings,credentials,events:{onAnyUpdate:()=>()=>{},on回合收尾:()=>()=>{}} as never,models:{available:options.available??(async id=>[id==='alpha'?'a':'b'])},...(options.ask?{askOnce:options.ask}:{}),keyCheckTimeoutMs:1000})
 const backend=make();return{backend,make,keys,routes,registry,db,first:async()=>((await backend.getProviders({})) as any).agents[0]?.provider,saved:()=> (db.prepare("SELECT value FROM settings WHERE key = 'model.newTaskProvider'").get() as {value:string}|undefined)?.value}
}
it('legacy automatic agents use the latest credential, while declared native order is preserved',async()=>{
 expect(await fixture().first()).toBe('beta')
 expect(await fixture({declared:true}).first()).toBe('alpha')
})
it('explicitly saving an existing provider wins over insertion order and survives backend reconstruction',async()=>{
 const f=fixture();await f.backend.getProviders({});await f.backend.setCredential({providerId:'alpha',secret:'fixture-replacement'})
 expect(await f.first()).toBe('alpha');expect(f.saved()).toBe('alpha')
 expect(((await f.make().getProviders({})) as any).agents[0].provider).toBe('alpha')
 expect(f.routes.get('other')).toEqual({provider:'beta',model:'b'})
})
it('a successful session choice changes only its route and the future task preference',async()=>{
 const f=fixture({declared:true});await f.backend.setSessionModel({sessionId:'owner',provider:'beta',model:'b'})
 expect(await f.first()).toBe('beta');expect(f.saved()).toBe('beta')
 expect(f.routes.get('owner')).toEqual({provider:'beta',model:'b'});expect(f.routes.get('other')).toEqual({provider:'beta',model:'b'})
 await f.backend.setSessionModel({sessionId:'owner',provider:'alpha',model:'a'})
 expect(await f.first()).toBe('alpha');expect(f.routes.get('other')).toEqual({provider:'beta',model:'b'})
})
it('late credential validation cannot replace a newer provider intent',async()=>{
 const gate=Promise.withResolvers<{text:string;model:string}>();let entered=false
 const f=fixture({ask:async target=>{if(!('provider' in target))throw new Error('expected provider key check');if(target.provider==='beta'){entered=true;return gate.promise}return{text:'ok',model:target.model}}})
 const old=f.backend.setCredential({providerId:'beta',secret:'fixture-old'})
 try{await vi.waitFor(()=>expect(entered).toBe(true));await f.backend.setCredential({providerId:'alpha',secret:'fixture-new'});gate.resolve({text:'ok',model:'b'});await old;expect(await f.first()).toBe('alpha');expect(f.saved()).toBe('alpha')}
 finally{gate.resolve({text:'ok',model:'b'});await old}
})
it.each(['replace','delete'] as const)('an old failed validation cannot restore a warning after credential %s',async mode=>{
 vi.spyOn(console,'error').mockImplementation(()=>{});const gate=Promise.withResolvers<{text:string;model:string}>();let entered=false,first=true
 const f=fixture({ask:async target=>{if(!('provider' in target))throw new Error('expected provider key check');if(first){first=false;entered=true;return gate.promise}return{text:'ok',model:target.model}}})
 const old=f.backend.setCredential({providerId:'alpha',secret:'fixture-old'})
 try{
  await vi.waitFor(()=>expect(entered).toBe(true))
  if(mode==='replace')await f.backend.setCredential({providerId:'alpha',secret:'fixture-current'})
  else await f.backend.deleteCredential({providerId:'alpha'})
  gate.reject(new Error('401 Incorrect API key'));await old
  expect(((await f.backend.getProviders({})) as any).unusable).toEqual([])
 }finally{gate.resolve({text:'ok',model:'a'});await old}
})
it('hard key failure and rejected model switches keep the previous preference',async()=>{
 vi.spyOn(console,'error').mockImplementation(()=>{});let fail=false
 const f=fixture({ask:async target=>{if(!('provider' in target))throw new Error('expected provider key check');if(fail)throw new Error('401 Incorrect API key');return{text:'ok',model:target.model}},setModel:async()=>{throw new Error('busy')}})
 await f.backend.setCredential({providerId:'beta',secret:'fixture-good'});expect(f.saved()).toBe('beta');fail=true
 await f.backend.setCredential({providerId:'alpha',secret:'fixture-bad'});expect(f.saved()).toBe('beta')
 await expect(f.backend.setSessionModel({sessionId:'owner',provider:'alpha',model:'a'})).rejects.toThrow('busy');expect(f.saved()).toBe('beta')
})
it('a model selection takes precedence over a previously started credential check',async()=>{
 const gate=Promise.withResolvers<{text:string;model:string}>();let entered=false
 const f=fixture({ask:async()=>{entered=true;return gate.promise}}),old=f.backend.setCredential({providerId:'beta',secret:'fixture-old'})
 try{await vi.waitFor(()=>expect(entered).toBe(true));await f.backend.setSessionModel({sessionId:'owner',provider:'alpha',model:'a'});gate.resolve({text:'ok',model:'b'});await old;expect(f.saved()).toBe('alpha');expect(await f.first()).toBe('alpha')}
 finally{gate.resolve({text:'ok',model:'b'});await old}
})
it.each(['success','failure'])('a catalog request suspended before deletion cannot resurrect an automatic agent or warning (%s)',async mode=>{
 const gate=Promise.withResolvers<string[]>();let entered=false,first=true
 const f=fixture({available:async id=>{if(id==='alpha'&&first){first=false;entered=true;return gate.promise}return[id==='alpha'?'a':'b']}})
 const loading=f.backend.getProviders({})
 try{await vi.waitFor(()=>expect(entered).toBe(true));await f.backend.deleteCredential({providerId:'alpha'});if(mode==='success')gate.resolve(['a']);else gate.reject(new Error('obsolete catalog failure'));const result=await loading;expect((result as any).unusable).toEqual([]);expect(((await f.backend.getProviders({})) as any).agents.map((a:any)=>a.provider)).toEqual(['beta'])}
 finally{gate.resolve(['a']);await loading}
})
