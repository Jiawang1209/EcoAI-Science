import {beforeEach,expect,it} from 'vitest'
import {loadProviders} from '../../src/ui/state/sync.js'
import {$providers,setProviders} from '../../src/ui/state/catalog.js'
import {$notes} from '../../src/ui/state/connection.js'
const catalog=(provider:string)=>({agents:[{agentId:provider,kind:'native' as const,provider,model:'fixture-model'}],providers:[]})
beforeEach(()=>{setProviders({agents:[],providers:[]});$notes.set([])})
it.each(['success','error'])('an older catalog %s cannot overwrite a newer provider order or show a stale error',async mode=>{
 const old=Promise.withResolvers<unknown>(),recent=Promise.withResolvers<unknown>();let call=0
 const client={get:()=>++call===1?old.promise:recent.promise} as never
 const a=loadProviders(client),b=loadProviders(client);recent.resolve(catalog('newer'));await b
 if(mode==='success')old.resolve(catalog('older'));else old.reject(new Error('obsolete catalog failure'))
 await a;expect($providers.get().agents[0]?.agentId).toBe('newer');expect($notes.get()).toEqual([])
})
