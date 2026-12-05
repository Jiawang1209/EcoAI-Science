import {expect,it} from 'vitest'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createSubagentTool} from '../../src/subagent/tool.js'
import {OrchestrationStore} from '../../src/orchestration/store.js'
import {OrchestrationService} from '../../src/orchestration/service.js'
import {TaskContractSchema} from '../../src/protocol/task-contract.js'
import type {TaskReceipt} from '../../src/protocol/task-contract.js'
const marker='任务回执（格式/文件检查不等于科学验收）：'
async function fixture(){
 const root=mkdtempSync(join(tmpdir(),'ecoai-foreground-receipt-'))
 mkdirSync(join(root,'.dawn/agents'),{recursive:true})
 writeFileSync(join(root,'.dawn/agents/writer.md'),'---\nname: writer\ndescription: private fixture\ntools: read, write, bash\n---\nFollow the frozen task.\n')
 writeFileSync(join(root,'out.txt'),'host checked output\n')
 const store=new OrchestrationStore(root,'owner'),service=new OrchestrationService(store,2)
 let spawns=0
 const tool=createSubagentTool({sessionId:'owner',projectRoot:root,orchestration:service,taskPolicy:()=> 'allow-all',emit:()=>{},context:{provider:'fixture',model:'fixture',cwd:root,agentDirOf:i=>join(root,'run',String(i))},childOf:()=>{
  spawns++;return{command:process.execPath,args:['-e',`let s='';process.stdin.on('data',x=>s+=x).on('end',()=>{const p=JSON.parse(s),output=p.task.includes('INVALID_CHILD_RESULT')?'claimed complete':p.task.includes('PLAIN_CHILD_RESULT')?'ordinary result':JSON.stringify({summary:'child claimed output',blockers:[],deliverables:[{path:'out.txt'}],execution:{state:'not_run',note:'no analysis run'},verification:{state:'unreviewed',note:'no scientific review'}});console.log(JSON.stringify({type:'done',ok:true,output}))})`]}
 }})
 return{root,tool,store,spawns:()=>spawns,close:async()=>{try{await service.close()}finally{rmSync(root,{recursive:true,force:true})}}}
}
function receipts(text:string):TaskReceipt[]{return text.split('\n').filter(line=>line.startsWith(marker)).map(line=>JSON.parse(line.slice(marker.length)) as TaskReceipt)}
for(const mode of ['accepted','blocked','invalid','ordinary'] as const)it(`foreground result reports the host decision: ${mode}`,async()=>{
 const f=await fixture()
 try{
  const result=await f.tool.execute('foreground',{agent:'writer',task:mode==='invalid'?'INVALID_CHILD_RESULT':mode==='ordinary'?'PLAIN_CHILD_RESULT':'check declared output',...(mode==='ordinary'?{}:{contract:TaskContractSchema.parse({access:'workspace-write',inputs:mode==='blocked'?['missing.csv']:[],outputs:['out.txt']})})})
  const body=result.content.map(b=>b.text).join('\n'),host=f.store.list()[0]!.result?.receipt
  if(mode==='ordinary'){expect(host).toBeUndefined();expect(body).toContain('ordinary result');expect(receipts(body)).toEqual([]);expect(Boolean(result.isError)).toBe(false)}
  else{expect(host?.state).toBe(mode);expect(receipts(body)).toEqual([host]);expect(Boolean(result.isError)).toBe(mode!=='accepted');expect(body).toContain('格式/文件检查不等于科学验收')}
  expect(f.spawns()).toBe(mode==='blocked'?0:1)
 }finally{await f.close()}
})
it('parallel results preserve separate accepted and blocked host receipts',async()=>{
 const f=await fixture()
 try{
  const result=await f.tool.execute('parallel',{tasks:[{agent:'writer',task:'first',contract:TaskContractSchema.parse({access:'workspace-write',outputs:['out.txt']})},{agent:'writer',task:'second',contract:TaskContractSchema.parse({inputs:['missing.csv']})}]})
  const body=result.content.map(b=>b.text).join('\n'),host=f.store.list().map(c=>c.result?.receipt)
  expect(host.map(r=>r?.state)).toEqual(['accepted','blocked']);expect(receipts(body)).toEqual(host);expect(Boolean(result.isError)).toBe(true);expect(f.spawns()).toBe(1)
 }finally{await f.close()}
})
it('a blocked chain returns its host receipt and retains the downstream-not-executed warning',async()=>{
 const f=await fixture()
 try{
  const result=await f.tool.execute('chain',{chain:[{agent:'writer',task:'first',contract:TaskContractSchema.parse({inputs:['missing.csv']})},{agent:'writer',task:'must not run'}]})
  const body=result.content.map(b=>b.text).join('\n'),host=f.store.list()[0]!.result?.receipt
  expect(host?.state).toBe('blocked');expect(receipts(body)).toEqual([host]);expect(body).toContain('后续步骤没有执行');expect(Boolean(result.isError)).toBe(true);expect(f.spawns()).toBe(0)
 }finally{await f.close()}
})
