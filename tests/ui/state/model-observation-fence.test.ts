import {beforeEach,expect,it} from 'vitest'
import {$sessionModels,$contextUsage,setSessionModel} from '../../../src/ui/state/catalog.js'
import {$activeSessionId} from '../../../src/ui/state/view.js'
import {loadContextUsage} from '../../../src/ui/state/sync.js'
import type {ContextUsage} from '../../../src/ui/panels.js'
const usage=(model:string,provider?:string):ContextUsage=>({model,...(provider?{provider}:{}),bytes:{system:1,tools:2,history:3}})
function delayed(){let resolve!:(value:ContextUsage)=>void;const client={get:()=>new Promise<ContextUsage>(r=>{resolve=r})};return{client:client as never,resolve:(value:ContextUsage)=>resolve(value)}}
beforeEach(()=>{$sessionModels.set({});$contextUsage.set(undefined);$activeSessionId.set('owner')})
it('restores the current runtime model and usage',async()=>{
 const current=usage('current','service')
 await loadContextUsage({get:async()=>current} as never,'owner')
 expect($sessionModels.get().owner).toEqual({model:'current',provider:'service'});expect($contextUsage.get()).toEqual(current)
})
it.each(['switch','same-select','navigate'])('rejects a late model and usage observation after %s',async action=>{
 setSessionModel('owner','chosen','service')
 const d=delayed(),pending=loadContextUsage(d.client,'owner')
 if(action==='navigate')$activeSessionId.set('other')
 else setSessionModel('owner',action==='switch'?'new-choice':'chosen','service')
 d.resolve(usage('stale','old-service'));await pending
 expect($sessionModels.get().owner).toEqual({model:action==='switch'?'new-choice':'chosen',provider:'service'})
 expect($sessionModels.get().other).toBeUndefined();expect($contextUsage.get()).toBeUndefined()
})
it('an explicit choice in another owner does not invalidate this owner',async()=>{
 const d=delayed(),pending=loadContextUsage(d.client,'owner')
 setSessionModel('other','other-model','other-service')
 const current=usage('current','service');d.resolve(current);await pending
 expect($sessionModels.get().owner).toEqual({model:'current',provider:'service'});expect($contextUsage.get()).toEqual(current)
 expect($sessionModels.get().other).toEqual({model:'other-model',provider:'other-service'})
})
it('one passive model observation does not revoke another pending read of the same session',async()=>{
 const first=delayed(),second=delayed(),a=loadContextUsage(first.client,'owner'),b=loadContextUsage(second.client,'owner')
 first.resolve(usage('current','service'));await a
 const next={...usage('current','service'),bytes:{system:4,tools:5,history:6}}
 second.resolve(next);await b
 expect($contextUsage.get()).toEqual(next);expect($sessionModels.get().owner).toEqual({model:'current',provider:'service'})
})
it('a valid model observation without provider preserves the current service',async()=>{
 setSessionModel('owner','old-model','current-service')
 const next=usage('runtime-model');await loadContextUsage({get:async()=>next} as never,'owner')
 expect($sessionModels.get().owner).toEqual({model:'runtime-model',provider:'current-service'});expect($contextUsage.get()).toEqual(next)
})
