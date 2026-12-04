import {beforeEach,expect,it} from 'vitest'
import {$artifacts,setArtifacts} from '../../src/ui/state/catalog.js'
import {$activeSessionId} from '../../src/ui/state/view.js'
import {loadArtifacts} from '../../src/ui/state/sync.js'
const list=()=>({artifacts:[],unknown:[]})
function delayed(){let resolve!:(value:unknown)=>void,reject!:(error:Error)=>void;return{client:{get:()=>new Promise((yes,no)=>{resolve=yes;reject=no})}as never,resolve:(v:unknown)=>resolve(v),reject:(e:Error)=>reject(e)}}
beforeEach(()=>{$activeSessionId.set('owner');setArtifacts(undefined)})
it.each([false,true])('keeps the newer same-session list after an old response (failure=%s)',async failure=>{
 const d=delayed(),pending=loadArtifacts(d.client,'owner'),current=list()
 await loadArtifacts({get:async()=>current}as never,'owner')
 if(failure)d.reject(Error('older failure'));else d.resolve(list())
 await pending;expect($artifacts.get()).toBe(current)
})
it('keeps a current error when an older successful list arrives later',async()=>{
 const d=delayed(),pending=loadArtifacts(d.client,'owner')
 await loadArtifacts({get:async()=>{throw Error('current failure')}}as never,'owner')
 d.resolve(list());await pending
 expect($artifacts.get()).toMatchObject({error:'current failure'})
})
it('retains the active-owner guard for a late response',async()=>{
 const d=delayed(),pending=loadArtifacts(d.client,'owner'),current=list()
 $activeSessionId.set('other');setArtifacts(current);d.resolve(list());await pending
 expect($artifacts.get()).toBe(current)
})
it.each([false,true])('keeps an explicit clear after an old response (failure=%s)',async failure=>{
 const d=delayed(),pending=loadArtifacts(d.client,'owner')
 await loadArtifacts({get:()=>{throw Error('clear must not request')}}as never,undefined)
 if(failure)d.reject(Error('older failure'));else d.resolve(list())
 await pending;expect($artifacts.get()).toBeUndefined()
})
