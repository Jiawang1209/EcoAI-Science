import {expect,it} from 'vitest'
import {realpathSync} from 'node:fs'
// @ts-expect-error shared JavaScript rehearsal evidence verifier
import {FRESH_KERNEL_CODE,FRESH_KERNEL_MARKER,verifyFreshKernelEvidence} from '../../scripts/rehearsal-fresh-proof.mjs'

function evidence(answer=42,executable=process.execPath):any[]{return[
 {type:'tool',id:'tool',name:'run_code',status:'ok',input:{language:'python',code:FRESH_KERNEL_CODE}},
 {type:'kernelOutput',id:'out',language:'python',runId:'owned-run',kernelInstanceId:'owned-kernel',kernelRevision:1,output:{kind:'stream',stream:'stdout',text:FRESH_KERNEL_MARKER+JSON.stringify({answer,executable})+'\n'}},
]}
it('accepts host-issued successful Python output with matching interpreter and execution identity',()=>{
 expect(verifyFreshKernelEvidence(evidence(),process.execPath)).toMatchObject({answer:42,executable:realpathSync(process.execPath),runId:'owned-run',kernelInstanceId:'owned-kernel'})
})
it('accepts current host output without the protocol-optional runId, retaining instance, revision and tool identity',()=>{
 const items=evidence();delete items[1].runId
 expect(verifyFreshKernelEvidence(items,process.execPath)).toMatchObject({answer:42,toolCallId:'tool',kernelInstanceId:'owned-kernel',kernelRevision:1})
})
it('does not accept 42 in user, model or tool text without a real kernel output',()=>{
 expect(()=>verifyFreshKernelEvidence([{type:'turn',who:'user',text:'42'},{type:'turn',who:'agent',text:'42'},{...evidence()[0],result:'42'}],process.execPath)).toThrow()
})
it('rejects an actually wrong numeric result',()=>{expect(()=>verifyFreshKernelEvidence(evidence(49),process.execPath)).toThrow(/42/)})
it('rejects a different executable even when the numeric result is correct',()=>{expect(()=>verifyFreshKernelEvidence(evidence(42,'/bin/echo'),process.execPath)).toThrow(/interpreter/i)})
it.each(['tool-error','kernel-error','stderr','truncated','missing-instance','missing-revision'])('rejects incomplete or failed kernel evidence: %s',mode=>{
 const items=evidence()
 if(mode==='tool-error')items[0].status='error'
 if(mode==='kernel-error')items.push({type:'kernelOutput',language:'python',output:{kind:'error',name:'Error',value:'owned control'}})
 if(mode==='stderr')items[1].output.stream='stderr'
 if(mode==='truncated')items[1].output.truncated={originalBytes:100,keptBytes:10}
 if(mode==='missing-instance')delete items[1].kernelInstanceId
 if(mode==='missing-revision')delete items[1].kernelRevision
 expect(()=>verifyFreshKernelEvidence(items,process.execPath)).toThrow()
})
