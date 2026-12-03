import {beforeEach,expect,it} from 'vitest'
import {loadContextUsage} from '../../src/ui/state/sync.js'
import {$sessionModels,setSessionModel} from '../../src/ui/state/catalog.js'
import {$activeSessionId} from '../../src/ui/state/view.js'
beforeEach(()=>{$sessionModels.set({});$activeSessionId.set('owner')})
it('hydrates the selected provider/model for a cold session',async()=>{
 await loadContextUsage({get:async()=>({provider:'groq',model:'groq-mock',bytes:{system:0,tools:0,history:0}})} as never,'owner')
 expect($sessionModels.get().owner).toEqual({provider:'groq',model:'groq-mock'})
})
it.each(['switch','newer'])('ignores late route metadata after %s',async mode=>{
 const gate=Promise.withResolvers<unknown>()
 const pending=loadContextUsage({get:()=>gate.promise} as never,'owner')
 if(mode==='switch')$activeSessionId.set('other')
 else setSessionModel('owner','new-model','new-provider')
 gate.resolve({provider:'groq',model:'groq-mock',bytes:{system:0,tools:0,history:0}});await pending
 expect($sessionModels.get().owner).toEqual(mode==='switch'?undefined:{model:'new-model',provider:'new-provider'})
})
