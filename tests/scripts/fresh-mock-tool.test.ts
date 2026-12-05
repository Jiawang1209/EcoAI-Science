import {expect,it} from 'vitest'
// @ts-expect-error shared deterministic JavaScript model decision
import {freshInstallTool} from '../../scripts/mock-fresh-install.mjs'
// @ts-expect-error shared JavaScript local authorization fixture
import {startRehearsalModel} from '../../scripts/rehearsal-fixture.mjs'

const body={model:'deepseek-flash',stream:false,messages:[{role:'user',content:'Owned fresh kernel: run the configured Python'}],tools:[{type:'function',function:{name:'run_code'}}]}
it('proposes a single exposed real kernel tool only for the current fresh turn',()=>{
 expect(freshInstallTool(body)).toMatchObject({toolName:'run_code',args:{language:'python'}})
 expect(freshInstallTool({...body,tools:[]})).toBeUndefined()
 expect(freshInstallTool({...body,messages:[{role:'user',content:'ordinary request'}]})).toBeUndefined()
 expect(freshInstallTool({...body,messages:[...body.messages,{role:'assistant',tool_calls:[{id:'actual',function:{name:'run_code'}}]},{role:'tool',tool_call_id:'actual',content:'actual kernel output'}]})).toBeUndefined()
})
it('passes a supplied decision through the real shared HTTP model and authorization gate',async()=>{
 const receipt={stage:'owned-fresh',authorization:[]},key='owned-fresh-model-control',fixture=await startRehearsalModel(receipt,key,{toolCall:freshInstallTool})
 try{
  const response=await fetch(fixture.url+'/chat/completions',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+key},body:JSON.stringify(body)})
  expect(response.ok).toBe(true)
  const result=await response.json();expect(result.choices[0].message.tool_calls?.[0]?.function.name).toBe('run_code')
 }finally{await fixture.close()}
 expect(fixture.snapshot()).toMatchObject({drained:true,authorized:1,rejected:0,chatAndAuxRequests:1})
})
