import {expect,it} from 'vitest'
// @ts-expect-error shared deterministic JavaScript inference server
import {startMockInferenceServer} from '../../scripts/mock-inference-server.mjs'
it('holds a marked mock tool response for live request cleanup without running a tool',async()=>{
 let entered!:()=>void;const requested=new Promise<void>(r=>{entered=r})
 const server=await startMockInferenceServer({toolCall:()=>{entered();return{toolName:'read',args:{path:'hold.txt'},responseDelayMs:250}}})
 let settled=false
 try{
  const response=fetch(`${server.url}/chat/completions`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({model:'m',stream:true,messages:[{role:'user',content:'fixture hold'}]})}).then(async result=>{const body=await result.text();settled=true;return body})
  await requested;await new Promise(r=>setTimeout(r,75));expect(settled).toBe(false)
  expect(await response).toContain('read');expect(settled).toBe(true)
 }finally{await server.close()}
})
