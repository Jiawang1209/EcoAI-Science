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
 const backend=make();return{backend,make,keys,routes,registry,db,settings,first:async()=>((await backend.getProviders({})) as any).agents[0]?.provider,saved:()=> (db.prepare("SELECT value FROM settings WHERE key = 'model.newTaskProvider'").get() as {value:string}|undefined)?.value}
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

it('soft verification failures keep the newly saved provider usable with an honest warning',async()=>{
 vi.spyOn(console,'error').mockImplementation(()=>{})
 const f=fixture({ask:async()=>{throw new Error('ECONNREFUSED fixture endpoint')}})
 await f.backend.setCredential({providerId:'alpha',secret:'fixture-unverified'})
 expect(f.saved()).toBe('alpha');expect(await f.first()).toBe('alpha')
 expect(((await f.backend.getProviders({})) as any).unusable).toEqual([expect.objectContaining({providerId:'alpha',kind:'key',soft:true})])
})
it('preference persistence failure does not misreport or roll back the actual successful session model switch',async()=>{
 vi.spyOn(console,'error').mockImplementation(()=>{});const f=fixture()
 await f.backend.setCredential({providerId:'beta',secret:'fixture-good'})
 vi.spyOn(f.settings,'set').mockImplementation(()=>{throw new Error('fixture database is read-only')})
 await f.backend.setSessionModel({sessionId:'owner',provider:'alpha',model:'a'})
 expect(f.routes.get('owner')).toEqual({provider:'alpha',model:'a'});expect(await f.first()).toBe('alpha');expect(f.saved()).toBe('beta')
 expect(((await f.make().getProviders({})) as any).agents[0].provider).toBe('beta')
})
it('removing the preferred key falls back without deleting manually declared agents',async()=>{
 const f=fixture({declared:true});f.registry.agents.manualBeta={kind:'native',provider:'beta',model:'b',capabilities:['chat']}
 await f.backend.setSessionModel({sessionId:'owner',provider:'beta',model:'b'});expect(await f.first()).toBe('beta')
 await f.backend.deleteCredential({providerId:'beta'})
 expect(await f.first()).toBe('alpha');expect(f.registry.agents.manualBeta).toBeDefined();expect(f.saved()).toBe('beta')
})

it.each(['success','failure'])('a pending catalog cannot override a differently named native declaration (%s)',async mode=>{
 const gate=Promise.withResolvers<string[]>();let entered=false,first=true
 const f=fixture({available:async id=>{if(id==='alpha'&&first){first=false;entered=true;return gate.promise}return['b']}}),loading=f.backend.getProviders({})
 try{
  await vi.waitFor(()=>expect(entered).toBe(true))
  f.registry.agents.manualAlpha={kind:'native',provider:'alpha',model:'explicit-model',capabilities:['chat']}
  if(mode==='success')gate.resolve(['automatic-model']);else gate.reject(new Error('obsolete catalog failure'))
  const result=await loading as any
  expect(result.agents.filter((a:any)=>a.provider==='alpha')).toEqual([expect.objectContaining({agentId:'manualAlpha',model:'explicit-model'})]);expect(result.unusable).toEqual([])
 }finally{gate.resolve(['automatic-model']);await loading}
})
it('a connection-backed automatic agent remains automatic when its optional credential is removed',async()=>{
 const f=fixture();f.registry.providers={alpha:{baseUrl:'http://127.0.0.1:9/v1',models:['a']}}
 expect(await f.first()).toBe('beta');await f.backend.deleteCredential({providerId:'alpha'})
 expect(await f.first()).toBe('beta');expect(f.registry.agents.alpha).toBeDefined()
})
it('legacy fallback excludes a newly added provider that failed hard validation',async()=>{
 vi.spyOn(console,'error').mockImplementation(()=>{});const f=fixture({ask:async()=>{throw new Error('401 Incorrect API key')}})
 await f.backend.setCredential({providerId:'gamma',secret:'fixture-rejected'})
 expect(await f.first()).toBe('beta');expect(f.saved()).toBeUndefined()
})
