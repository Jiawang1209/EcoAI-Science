import {afterAll,beforeAll,expect,it} from 'vitest'
// @ts-expect-error shared development/Electron fixture is JavaScript
import {startMockInferenceServer} from '../../scripts/mock-inference-server.mjs'

let server:Awaited<ReturnType<typeof startMockInferenceServer>>
beforeAll(async()=>{server=await startMockInferenceServer()})
afterAll(async()=>{await server.close()})
const tools=['subagent_context_sources','subagent'].map(name=>({type:'function',function:{name,parameters:{type:'object'}}}))
const user={role:'user',content:'演示证据交接'}
const source={role:'assistant',tool_calls:[{id:'source',type:'function',function:{name:'subagent_context_sources',arguments:'{}'}}]}
const catalog={messages:[{id:'ordinary',preview:'另一条已完成消息'},{id:'early',preview:'早期约束：单位 synthetic'}],route:{steps:[{id:'analysis'}]}}
const result=(value:unknown)=>({role:'tool',tool_call_id:'source',content:JSON.stringify(value)})
async function ask(messages:unknown[],available=tools,host=server){
 const response=await fetch(host.url+'/chat/completions',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({model:'deepseek-flash',stream:false,messages,tools:available})})
 expect(response.status).toBe(200)
 const reply=await response.json(),call=reply.choices[0].message.tool_calls?.[0]?.function
 return call?{name:call.name,args:JSON.parse(call.arguments)}:undefined
}
it('discovers actual sources before delegating in the default shared server',async()=>{
 expect(await ask([user])).toEqual({name:'subagent_context_sources',args:{}})
})
it('selects the early message and optional route from the matching tool response',async()=>{
 expect(await ask([user,source,result(catalog)])).toMatchObject({name:'subagent',args:{agent:'data-auditor',handoff:{recentMessages:1,messageIds:['early'],routeStepId:'analysis'}}})
})
it('accepts text blocks and falls back to the first valid message without a route',async()=>{
 const blocks={role:'tool',tool_call_id:'source',content:[{type:'text',text:JSON.stringify({messages:[null,{id:'',preview:'bad'},{id:'first',preview:'完成消息'}]})}]}
 expect(await ask([{role:'user',content:[{type:'text',text:'演示证据交接'}]},source,blocks])).toMatchObject({name:'subagent',args:{handoff:{messageIds:['first']}}})
 expect((await ask([user,source,blocks]))?.args.handoff).not.toHaveProperty('routeStepId')
})
it('does not delegate twice in the same user turn',async()=>{
 const delegated={role:'assistant',tool_calls:[{id:'child',function:{name:'subagent',arguments:'{}'}}]}
 expect(await ask([user,source,result(catalog),delegated,{role:'tool',tool_call_id:'child',content:'done'}])).toBeUndefined()
})
it('does not trigger on a previous user turn or absent required tools',async()=>{
 expect(await ask([user,source,result(catalog),{role:'user',content:'继续讨论单位'}])).toBeUndefined()
 expect(await ask([user],tools.slice(0,1))).toBeUndefined()
 expect(await ask([user],tools.slice(1))).toBeUndefined()
 expect(await ask([{role:'user',content:'讨论证据交接'}])).toBeUndefined()
})
it('requires a matching source response in the current turn',async()=>{
 expect(await ask([user,source,{...result(catalog),tool_call_id:'foreign'}])).toBeUndefined()
 expect(await ask([source,result(catalog),user])).toEqual({name:'subagent_context_sources',args:{}})
})
it.each([null,[],{error:'denied',...catalog},{messages:[]},{messages:[{id:3,preview:'早期约束'}]},{messages:[{id:'a',preview:null}]}])('ignores unsuccessful or invalid source catalogs: %j',async value=>{
 expect(await ask([user,source,result(value)])).toBeUndefined()
})
it('ignores invalid JSON and omits invalid route ids',async()=>{
 expect(await ask([user,source,{role:'tool',tool_call_id:'source',content:'not JSON'}])).toBeUndefined()
 const call=await ask([user,source,result({...catalog,route:{steps:[{id:3}]}})])
 expect(call?.name).toBe('subagent');expect(call?.args.handoff).not.toHaveProperty('routeStepId')
})
it('preserves explicit callback priority and exclusive scenario ownership',async()=>{
 const override=await startMockInferenceServer({toolCall:()=>({toolName:'read',args:{path:'README.md'}})})
 try{expect(await ask([user],tools,override)).toEqual({name:'read',args:{path:'README.md'}})}finally{await override.close()}
 const exclusive=await startMockInferenceServer({scenario:{toolCall:()=>undefined,reply:()=> 'exclusive scenario'}})
 try{expect(await ask([user],tools,exclusive)).toBeUndefined()}finally{await exclusive.close()}
})
