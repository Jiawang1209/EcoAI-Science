import {afterEach,expect,it,vi} from 'vitest'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {NativeRuntime} from '../../src/runtime/native.js'
import {sharedTaskOutputLocks,outputLockScope} from '../../src/bot/output-locks.js'
const roots:string[]=[]
afterEach(()=>{for(const root of roots.splice(0))rmSync(root,{recursive:true,force:true})})
async function fixture(){
 const root=mkdtempSync(join(tmpdir(),'dawn-route-audit-'));roots.push(root)
 const initial={provider:'audit-kimi',model:'kimi-fixture'},selected={provider:'audit-deepseek',model:'deepseek-fixture'},modelsPath=join(root,'models.json'),entry=join(root,'child.cjs'),captured=join(root,'child-routes.jsonl')
 writeFileSync(modelsPath,JSON.stringify({providers:Object.fromEntries([initial,selected].map(r=>[r.provider,{baseUrl:'http://127.0.0.1:9/v1',api:'openai-completions',apiKey:'fixture-only',models:[{id:r.model,name:r.model,input:['text'],reasoning:false,contextWindow:8192,maxTokens:512,cost:{input:0,output:0,cacheRead:0,cacheWrite:0}}]}]))}))
 mkdirSync(join(root,'.dawn/agents'),{recursive:true});writeFileSync(join(root,'.dawn/agents/router.md'),'---\nname: router\ndescription: route fixture\ntools: read\n---\nReturn the route only.')
 writeFileSync(entry,`require('node:readline').createInterface({input:process.stdin}).once('line',line=>{const s=JSON.parse(line);require('node:fs').appendFileSync(${JSON.stringify(captured)},JSON.stringify({provider:s.provider,model:s.model})+'\\n');process.stdout.write(JSON.stringify({type:'done',ok:true,output:'route captured'})+'\\n',()=>process.exit(0))})`)
 const rt=new NativeRuntime({modelsPath,subagentChildEntry:entry,subagents:{自带目录:join(root,'empty')},credentials:{read:async id=>[initial.provider,selected.provider].includes(id)?{type:'api_key',key:'fixture-only'}:undefined,list:async()=>[initial,selected].map(r=>({providerId:r.provider,type:'api_key' as const})),modify:async()=>undefined,delete:async()=>{}}})
 const spec={sessionId:'owner',workspace:root,sessionDir:join(root,'session'),native:initial}
 await rt.start(spec)
 return{root,rt,spec,initial,selected,captured,tool:(name:string)=>(rt as any).sessions.get('owner').session.getToolDefinition(name)}
}
it('real ordinary team progress resets repeated waits, while timestamp-only updates cannot bypass the loop guard',async()=>{
 const{rt,tool}=await fixture()
 try{
  const result=await tool('team_create').execute('progress',{name:'progress',goal:'finish two real tasks',members:[],tasks:[{id:'t1',subject:'first',assignee:'captain'},{id:'t2',subject:'second',assignee:'captain'}]})
  expect(result.isError,result.content[0]?.text).not.toBe(true)
  const internal=rt as any,team=internal.botTeams.get('owner'),guard=internal.sessions.get('owner').stuck,calls=[{name:'team_wait',input:{timeoutSec:10}}]
  for(let i=0;i<4;i++)expect(guard.check(calls)).toBeUndefined()
  team.scheduler.改(team.current.id,(value:any)=>{value.tasks[0].status='completed'})
  expect(guard.check(calls)).toBeUndefined()
  for(let i=0;i<3;i++)expect(guard.check(calls)).toBeUndefined()
  team.scheduler.改(team.current.id,(value:any)=>{value.updatedAt=Date.now()+1})
  expect(guard.check(calls)).toMatch(/重复调用/)
 }finally{await rt.stop('owner')}
})
