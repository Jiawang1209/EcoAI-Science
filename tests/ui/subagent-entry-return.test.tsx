import {expect,it,vi} from 'vitest'
import {act,fireEvent,render,screen,within} from '@testing-library/react'
import {App} from '../../src/ui/App.js'
import {createClient} from '../../src/ui/client.js'
import {OPERATIONS,WORKBENCH_PROTOCOL_VERSION,type TranscriptItem,type SessionSummary} from '../../src/protocol/index.js'
import {setActiveSessionId,setActiveProjectId} from '../../src/ui/state/view.js'
import {setRightDockOpen,setRightDockTenant,$rightDockTenant} from '../../src/ui/state/right-dock.js'
import {$collaborationReturn,rememberCollaborationReturn,clearCollaborationReturn} from '../../src/ui/state/collaboration-return.js'
import {resetCollaborationViews} from '../../src/ui/state/collaboration-view.js'
import {$子转录id} from '../../src/ui/state/subagent-view.js'
import {showWorkbench} from '../../src/ui/state/app-page.js'
import {记跳过} from '../../src/ui/setup-wizard.js'
vi.mock('../../src/ui/terminal.js',()=>({TerminalPane:()=> <div/>}))
async function harness(call='c1'){
 clearCollaborationReturn();resetCollaborationViews();记跳过(true);showWorkbench();setActiveProjectId('p');setActiveSessionId('owner');setRightDockTenant('team');setRightDockOpen(false)
 const id=`owner#sub:${call}:0`,calls:string[]=[]
 const session:SessionSummary={sessionId:'owner',projectId:'p',agentId:'native',kind:'native',state:'alive',createdAt:'2026-12-05T00:00:00Z',pinned:false,sortOrder:1}
 const items:TranscriptItem[]=[{type:'turn',id:'u',who:'user',text:'inspect',final:true},{type:'subagents',id:`sub:${call}`,agents:[{index:0,agent:'fixture-scout',task:'inspect README',status:'ok'}]}]
 const client=createClient(async(op,request)=>{
  calls.push(op)
  const data=op==='getCapabilities'?{workbenchProtocolVersion:WORKBENCH_PROTOCOL_VERSION,operations:Object.keys(OPERATIONS),entityTypes:[],maxPageSize:200,readOnly:false}
   :op==='listProjects'?[{projectId:'p',name:'fixture',workspace:'/fixture/work',createdAt:session.createdAt,totalRunCount:0,totalSessionCount:1,unresolvedProblemCount:0}]
   :op==='getProviders'?{agents:[{agentId:'native',kind:'native',provider:'deepseek',model:'deepseek-flash'}],providers:[]}
   :op==='listCredentials'?{configured:['deepseek'],encrypted:true}
   :op==='getUpdateState'||op==='checkUpdate'?{自动检查:false,状态:{阶段:'idle',当前:'0.0.7'}}
   :op==='listTemporarySessions'?[]
   :op==='listSessions'?[session]
   :op==='subscribeSession'?{sessionId:'owner',kind:'native',revision:0,items,terminal:'',terminalTrimmed:false,state:'alive'}
   :op==='openSubagent'?{sessionId:id,kind:'native',revision:0,items:[{type:'turn',id:'child',who:'agent',text:'CHILD_RESULT',final:true}],terminal:'',terminalTrimmed:false,state:'alive',subagent:{agent:'fixture-scout',task:'inspect README',status:'ok',result:{text:'CHILD_RESULT'},canAsk:false}}
   :op==='controlSubagent'?{canSteer:false,canInterrupt:false,receipts:[]}
   :op==='getRunOverview'?{ownerSessionId:'owner',source:'live',runs:[{id:'child-run',kind:'subagent',label:'fixture-scout',address:[call,'0'],state:'completed',phase:'drained',epoch:1,updatedAt:1,contract:false}]}
   :op==='getContextUsage'?{bytes:{system:0,tools:0,history:0},model:'deepseek-flash',provider:'deepseek'}
   :op==='listArtifacts'?{artifacts:[],unknown:[]}
   :op==='listBots'?{bots:[]}
   :op==='listMcpServers'?{servers:[],problems:[]}
   :op==='listPlugins'?{plugins:[]}
   :op==='listArchivedSessions'?{sessions:[]}
   :op==='getInterpreters'?{}
   :op==='getAnalysisRoute'||op==='getPlanningContractSource'?{supported:false}
   :[]
  if(['subscribeSession','openSubagent','getRunOverview','controlSubagent'].includes(op))OPERATIONS[op as keyof typeof OPERATIONS].response.parse(data)
  return{ok:true,workbenchProtocolVersion:WORKBENCH_PROTOCOL_VERSION,data,warnings:[]}
 },()=>()=>{},async()=>null)
 const view=render(<App client={client}/>)
 const chip=await within(view.container.querySelector<HTMLElement>('main.main')!).findByRole('button',{name:/fixture-scout/})
 const origin={owner:'owner',kind:'subagent' as const,target:id,expanded:true,selection:'run:child-run',tab:'records' as const}
 return{...view,chip,origin,id,calls}
}
it('a main conversation chip reentry discards an old return origin and goes back to the child roster',async()=>{
 const h=await harness();await act(async()=>rememberCollaborationReturn(h.origin))
 fireEvent.click(h.chip)
 expect(screen.queryByRole('button',{name:'返回协作台'})).toBeNull()
 expect($collaborationReturn.get()).toBeUndefined()
 fireEvent.click(screen.getByRole('button',{name:'回到清单'}))
 expect($rightDockTenant.get()).toBe('subagent');expect($子转录id.get()).toBeUndefined()
 expect(screen.getByRole('button',{name:'看 fixture-scout（完成）'})).toBeTruthy()
})
it('a team chip routes to its team while consuming a stale subagent return origin',async()=>{
 const h=await harness('team:fixture');await act(async()=>rememberCollaborationReturn(h.origin))
 fireEvent.click(h.chip)
 expect($rightDockTenant.get()).toBe('team')
 expect($collaborationReturn.get()).toBeUndefined()
 expect(await screen.findByRole('region',{name:'运行总览'})).toBeTruthy()
})
it('the dedicated collaboration process entry retains its origin and restores the selected records tab',async()=>{
 const h=await harness()
 await act(async()=>{setRightDockTenant('team');setRightDockOpen(true)})
 const overview=await screen.findByRole('region',{name:'运行总览'})
 fireEvent.click(within(overview).getByRole('button',{name:'fixture-scout'}))
 fireEvent.click(within(overview).getByRole('tab',{name:'记录'}))
 fireEvent.click(within(overview).getByRole('button',{name:'查看子任务过程'}))
 expect($collaborationReturn.get()).toMatchObject({...h.origin,expanded:false})
 fireEvent.click(screen.getByRole('button',{name:'返回协作台'}))
 expect($collaborationReturn.get()).toBeUndefined();expect($rightDockTenant.get()).toBe('team')
 const returned=await screen.findByRole('region',{name:'运行总览'})
 expect(within(returned).getByRole('tab',{name:'记录'}).getAttribute('aria-selected')).toBe('true')
 expect(returned.querySelector('.collaboration-detail')?.getAttribute('data-selected-run')).toBe('child-run')
})
