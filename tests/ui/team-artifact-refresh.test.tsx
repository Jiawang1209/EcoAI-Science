import {expect,it,vi} from 'vitest'
import {act,render,waitFor} from '@testing-library/react'
import {App} from '../../src/ui/App.js'
import {createClient} from '../../src/ui/client.js'
import {OPERATIONS,WORKBENCH_PROTOCOL_VERSION,SessionUpdateSchema,type SessionSummary} from '../../src/protocol/index.js'
import {$activeSessionId,setActiveSessionId} from '../../src/ui/state/view.js'
import {$artifacts} from '../../src/ui/state/catalog.js'
import {$团队} from '../../src/ui/state/transcript.js'
import {记跳过} from '../../src/ui/setup-wizard.js'
import {taskTeamSnapshot} from '../../src/team/task-snapshot.js'
import {建团队} from '../../src/team/state.js'
import type {TaskArtifact} from '../../src/protocol/task-artifacts.js'
vi.mock('../../src/ui/terminal.js',()=>({TerminalPane:()=> <div/>}))
const file:TaskArtifact={path:'result.csv',kind:'table',ownerSessionId:'owner',target:{kind:'run',id:'run',epoch:1},version:{path:'result.csv',sha256:'a'.repeat(64),bytes:3},source:'live',acceptance:'accepted',scope:'final'}
const empty=()=>({artifacts:[],unknown:[]})
async function harness(initial?:TaskArtifact[]){
 记跳过(true)
 const calls:{op:string;request:unknown}[]=[],listeners=new Set<(raw:unknown)=>void>()
 const sessions:SessionSummary[]=['owner','other'].map(sessionId=>({sessionId,projectId:'scratch',agentId:'native',kind:'native',state:'alive',createdAt:'2026-12-05T00:00:00Z',pinned:false,sortOrder:1}))
 let catalog:ReturnType<typeof empty>&{taskArtifacts?:TaskArtifact[]}=initial?{...empty(),taskArtifacts:initial}:empty(),pending:Promise<unknown>|undefined
 const client=createClient(async(op,request)=>{
  calls.push({op,request})
  const data=op==='getCapabilities'?{workbenchProtocolVersion:WORKBENCH_PROTOCOL_VERSION,operations:Object.keys(OPERATIONS),entityTypes:[],maxPageSize:200,readOnly:false}
   :op==='getProviders'?{agents:[{agentId:'native',kind:'native',provider:'deepseek',model:'deepseek-flash',label:'fixture'}],providers:[]}
   :op==='listCredentials'?{configured:['deepseek'],encrypted:true}
   :op==='getUpdateState'||op==='checkUpdate'?{自动检查:false,状态:{阶段:'idle',当前:'0.0.7'}}
   :op==='listTemporarySessions'||op==='listSessions'?sessions
   :op==='subscribeSession'?{sessionId:(request as {sessionId:string}).sessionId,kind:'native',revision:0,items:[],terminal:'',terminalTrimmed:false,state:'alive'}
   :op==='getContextUsage'?{bytes:{system:0,tools:0,history:0},model:'deepseek-flash',provider:'deepseek'}
   :op==='listArtifacts'?await (()=>{const result=pending??Promise.resolve(catalog);pending=undefined;return result})()
   :op==='listBots'?{bots:[]}
   :op==='listMcpServers'?{servers:[],problems:[]}
   :op==='listPlugins'?{plugins:[]}
   :op==='listArchivedSessions'?{sessions:[]}
   :op==='getInterpreters'?{}
   :op==='getAnalysisRoute'||op==='getPlanningContractSource'?{supported:false}
   :[]
  return{ok:true,workbenchProtocolVersion:WORKBENCH_PROTOCOL_VERSION,data,warnings:[]}
 },callback=>{listeners.add(callback);return()=>listeners.delete(callback)},async()=>null)
 setActiveSessionId('owner');render(<App client={client}/>)
 await waitFor(()=>expect($artifacts.get()).toEqual(catalog))
 await act(async()=>{await Promise.resolve()})
 expect($activeSessionId.get()).toBe('owner');expect(listeners.size).toBeGreaterThan(0)
 const push=(sessionId:string,revision:number,type:'team'|'artifactsChanged')=>{
  const payload=SessionUpdateSchema.parse({workbenchProtocolVersion:WORKBENCH_PROTOCOL_VERSION,sessionId,revision,type,...(type==='team'?{team:taskTeamSnapshot(建团队({id:'team',name:'artifact fixture',goal:'software observation',captainSessionId:sessionId}))}:{})})
  for(const listener of listeners)listener(payload)
 }
 return{calls,push,available:()=>{catalog={...empty(),taskArtifacts:[file]}},clear:()=>{catalog=empty()},holdNext:(promise:Promise<unknown>)=>{pending=promise}}
}

it('the real App subscription reloads newly accepted task artifacts on an active Team update',async()=>{
 const h=await harness(),before=h.calls.filter(c=>c.op==='listArtifacts').length
 h.available();await act(async()=>h.push('owner',1,'team'))
 expect($团队.get()?.id).toBe('team')
 await waitFor(()=>expect($artifacts.get()?.taskArtifacts).toEqual([file]))
 expect(h.calls.filter(c=>c.op==='listArtifacts')).toHaveLength(before+1)
 expect(h.calls.filter(c=>c.op==='listArtifacts').at(-1)!.request).toEqual({sessionId:'owner'})
})
it('a Team update for another owner cannot reload or replace the active artifact list',async()=>{
 const h=await harness(),current=$artifacts.get(),before=h.calls.filter(c=>c.op==='listArtifacts').length
 h.available();await act(async()=>h.push('other',1,'team'))
 expect(h.calls.filter(c=>c.op==='listArtifacts')).toHaveLength(before)
 expect($artifacts.get()).toBe(current)
})
it('changing the current Team clears acceptance records absent from the new host snapshot',async()=>{
 const h=await harness([file]);expect($artifacts.get()?.taskArtifacts).toEqual([file])
 h.clear();await act(async()=>h.push('owner',1,'team'));expect($团队.get()?.id).toBe('team')
 await waitFor(()=>expect($artifacts.get()).toEqual(empty()))
})
it('a late earlier response cannot overwrite the newer Team-triggered artifact snapshot',async()=>{
 const h=await harness();let release!:(value:unknown)=>void
 h.holdNext(new Promise(resolve=>{release=resolve}))
 try{
  await act(async()=>h.push('owner',1,'artifactsChanged'))
  h.available();await act(async()=>h.push('owner',2,'team'))
  expect($团队.get()?.id).toBe('team')
  await waitFor(()=>expect($artifacts.get()?.taskArtifacts).toEqual([file]))
  await act(async()=>release(empty()))
  expect($artifacts.get()?.taskArtifacts).toEqual([file])
 }finally{release(empty())}
})
