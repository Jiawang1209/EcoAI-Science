import { afterEach, expect, it, vi } from 'vitest'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OrchestrationStore, childIdentity } from '../../src/orchestration/store.js'
import { OrchestrationService } from '../../src/orchestration/service.js'
import { createSubagentOrchestration } from '../../src/subagent/orchestration.js'
import { 子运行目录, 写元, type 子运行元 } from '../../src/subagent/run-dir.js'

const roots:string[]=[]
afterEach(()=>{for(const root of roots.splice(0))rmSync(root,{recursive:true,force:true})})
function setup(status:子运行元['status'],known=true){
 const root=mkdtempSync(join(tmpdir(),'ecoai-legacy-index-'));roots.push(root)
 const dir=子运行目录(root,'legacy',0)
 expect(写元(dir,{agent:'worker',task:'old task',status,startedAt:1,...(status==='error'?{error:'original backend failure'}:{result:{text:'old result'}})})).toBeUndefined()
 const original=readFileSync(join(dir,'meta.json'),'utf8')
 const service=new OrchestrationService(new OrchestrationStore(root,'p'))
 const id=childIdentity('subagent',['legacy','0'],'p')
 if(known)service.register('subagent',['legacy','0'],'worker')
 const childOf=vi.fn(()=>{throw new Error('must not replay a legacy child')})
 const attach=()=>createSubagentOrchestration({sessionId:'p',projectRoot:root,childOf,context:{provider:'p',model:'m',cwd:root,agentDirOf:i=>join(root,'unused',String(i))},运行目录:(call,index)=>子运行目录(root,call,index),emit:vi.fn()},service,vi.fn(),vi.fn())
 return {root,dir,original,service,id,childOf,attach}
}
it.each(['ok','error','running'] as const)('repairs a legacy %s index when registration persisted but status reconstruction did not',async status=>{
 const {dir,original,service,id,childOf,attach}=setup(status)
 const control=attach()
 try{
  const child=service.store.get(id)!
  expect(child.state).toBe(status==='ok'?'completed':status==='running'?'interrupted':'failed')
  if(status==='ok')expect(child.result).toEqual({ok:true,output:'old result'})
  if(status==='error')expect(child.result).toEqual({ok:false,output:'',error:'original backend failure'})
  if(status==='running'){expect(child.paused).toBe(true);expect(child.result).toBeUndefined()}
  expect(childOf).not.toHaveBeenCalled()
  expect(readFileSync(join(dir,'meta.json'),'utf8')).toBe(original)
 }finally{await control.mailbox.close()}
})
it('keeps a failed legacy backend reason when creating the index for the first time',async()=>{
 const {service,id,attach}=setup('error',false),control=attach()
 try{expect(service.store.get(id)?.result?.error).toBe('original backend failure')}finally{await control.mailbox.close()}
})
it.each(['execution','message'] as const)('does not overwrite a meaningful %s already recorded in the new index',async kind=>{
 const {service,id,attach}=setup('ok')
 if(kind==='execution')service.store.update(id,{epoch:1,state:'completed',result:{ok:true,output:'new result'}})
 else service.store.enqueue(id,'accepted','new task',true)
 const before=service.store.get(id),control=attach()
 try{expect(service.store.get(id)).toEqual(before)}finally{await control.mailbox.close()}
})
