import {afterAll,beforeAll,expect,it} from 'vitest'
// @ts-expect-error shared development/Electron fixture is JavaScript
import {startMockInferenceServer} from '../../scripts/mock-inference-server.mjs'
let server:Awaited<ReturnType<typeof startMockInferenceServer>>
beforeAll(async()=>{server=await startMockInferenceServer()})
afterAll(async()=>{await server.close()})
const tools=[{type:'function',function:{name:'subagent',parameters:{type:'object'}}}]
const user={role:'user',content:'演示委派预算'}
async function ask(messages:unknown[],available:unknown[]=tools,host=server){
 const response=await fetch(host.url+'/chat/completions',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({model:'deepseek-flash',stream:false,messages,tools:available})})
 expect(response.status).toBe(200)
 const reply=await response.json(),call=reply.choices[0].message.tool_calls?.[0]?.function
 return call?{name:call.name,args:JSON.parse(call.arguments)}:undefined
}
it('delegates through the default shared server to a built-in agent',async()=>{
 expect(await ask([user])).toEqual({name:'subagent',args:{agent:'data-auditor',task:'只读检查当前工作区，用一句话报告完成。'}})
})
it('accepts text block prompts',async()=>{
 expect((await ask([{role:'user',content:[{type:'text',text:'请演示委派预算'}]}]))?.name).toBe('subagent')
})
it('supports the flat tool name form',async()=>{
 expect((await ask([user],[{name:'subagent'}]))?.name).toBe('subagent')
})
it('does not delegate without the required tool or explicit phrase',async()=>{
 expect(await ask([user],[])).toBeUndefined()
 expect(await ask([{role:'user',content:'讨论委派预算'}])).toBeUndefined()
})
it('does not repeat after an assistant or tool result',async()=>{
 const assistant={role:'assistant',tool_calls:[{id:'child',function:{name:'subagent',arguments:'{}'}}]}
 expect(await ask([user,assistant])).toBeUndefined()
 expect(await ask([user,assistant,{role:'tool',tool_call_id:'child',content:'预算已用完'}])).toBeUndefined()
})
it('ignores old triggers and permits an explicit new user round',async()=>{
 const old=[user,{role:'assistant',content:'done'}]
 expect(await ask([...old,{role:'user',content:'继续讨论'}])).toBeUndefined()
 expect((await ask([...old,user]))?.name).toBe('subagent')
})
it('retains evidence discovery priority when both demos are explicitly requested',async()=>{
 expect((await ask([{role:'user',content:'演示证据交接，同时演示委派预算'}],[...tools,{type:'function',function:{name:'subagent_context_sources'}}]))?.name).toBe('subagent_context_sources')
})
it('preserves explicit callback priority and scenario exclusivity',async()=>{
 const override=await startMockInferenceServer({toolCall:()=>({toolName:'read',args:{path:'README.md'}})})
 try{expect((await ask([user],tools,override))?.name).toBe('read')}finally{await override.close()}
 const exclusive=await startMockInferenceServer({scenario:{toolCall:()=>undefined,reply:()=> 'exclusive'}})
 try{expect(await ask([user],tools,exclusive)).toBeUndefined()}finally{await exclusive.close()}
})
