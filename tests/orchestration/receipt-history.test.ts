import {afterEach,expect,it} from 'vitest'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {OrchestrationStore} from '../../src/orchestration/store.js'
import {readRunOverview,publicRunOverview} from '../../src/orchestration/run-overview.js'
import {TaskReceiptSchema} from '../../src/protocol/task-contract.js'
const roots:string[]=[]
afterEach(()=>{for(const root of roots.splice(0))rmSync(root,{recursive:true,force:true})})
function setup(){const root=mkdtempSync(join(tmpdir(),'ecoai-receipt-history-'));roots.push(root);const store=new OrchestrationStore(root,'owner');return{root,store,child:store.register('subagent',['legacy','0'],'worker')}}
for(const state of ['accepted','blocked','invalid'] as const)it(`restored ${state} host receipt survives event persistence and cold public inspection`,()=>{
 const {root,store,child}=setup(),receipt=TaskReceiptSchema.parse({version:1,state,summary:'host fact',deliverables:[]})
 store.update(child.id,{state:state==='accepted'?'completed':'failed',result:{ok:state==='accepted',output:'private child output',receipt}})
 const event=store.history().events.find(e=>e.type==='settled')!
 expect(event).toMatchObject({childId:child.id,epoch:0,receipt:state})
 const file=join(root,'orchestration/state.json'),before=readFileSync(file,'utf8'),overview=publicRunOverview(readRunOverview(root,'owner'))
 expect(overview.history?.events.find(e=>e.type==='settled')).toEqual(event)
 expect(new OrchestrationStore(root,'owner').history().events.find(e=>e.type==='settled')).toEqual(event)
 expect(readFileSync(file,'utf8')).toBe(before);expect(JSON.stringify(overview.history)).not.toContain('private child output')
})
it('events without receipts remain unknown and later results do not rewrite earlier events',()=>{
 const {store,child}=setup()
 store.update(child.id,{state:'running',epoch:1});store.update(child.id,{state:'completed',result:{ok:true,output:'ordinary'}})
 const before=store.history();expect(before.events.every(e=>e.receipt===undefined)).toBe(true)
 const receipt=TaskReceiptSchema.parse({version:1,state:'accepted',summary:'later host fact',deliverables:[]})
 store.update(child.id,{result:{ok:true,output:'later',receipt}})
 expect(store.history()).toEqual(before)
})
