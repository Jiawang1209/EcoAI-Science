import {expect,it,vi} from 'vitest'
import {act,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {App} from '../../src/ui/App.js'
import {createClient} from '../../src/ui/client.js'
import {OPERATIONS,WORKBENCH_PROTOCOL_VERSION,type SessionSummary} from '../../src/protocol/index.js'
import {setActiveProjectId,setActiveSessionId} from '../../src/ui/state/view.js'
import {setRightDockOpen,setRightDockTenant} from '../../src/ui/state/right-dock.js'
import {$notes} from '../../src/ui/state/connection.js'
import {showWorkbench} from '../../src/ui/state/app-page.js'
import {记跳过} from '../../src/ui/setup-wizard.js'
vi.mock('../../src/ui/terminal.js',()=>({TerminalPane:()=> <div/>}))
const content=(text:string)=>({kind:'text',mediaType:'text/markdown',text:`# ${text}`,bytes:text.length+2})
const directory={path:'/fixture/work',projectPath:'/fixture/work',parentPath:'/fixture',entries:['old.md','new.md'].map(name=>({name,kind:'file',modifiedAt:'2026-12-05T00:00:00Z'})),ignored:0,omitted:0}
async function harness(){
  记跳过(true);showWorkbench();setActiveProjectId('p');setActiveSessionId('owner');setRightDockOpen(true);setRightDockTenant('artifacts')
  let resolve!:(v:unknown)=>void,reject!:(e:Error)=>void
  const held=new Promise((yes,no)=>{resolve=yes;reject=no}),reads:{op:string;path:string}[]=[]
  const session:SessionSummary={sessionId:'owner',projectId:'p',agentId:'native',kind:'native',state:'alive',createdAt:'2026-12-05T00:00:00Z',pinned:false,sortOrder:1}
  const client=createClient(async(op,request)=>{
    const path=(request as {path?:string}).path??''
    if(op==='readFile'||op==='readBrowserFile')reads.push({op,path})
    const data=op==='getCapabilities'?{workbenchProtocolVersion:WORKBENCH_PROTOCOL_VERSION,operations:Object.keys(OPERATIONS),entityTypes:[],maxPageSize:200,readOnly:false}
      :op==='listProjects'?[{projectId:'p',name:'fixture',workspace:'/fixture/work',createdAt:session.createdAt,totalRunCount:0,totalSessionCount:1,unresolvedProblemCount:0}]
      :op==='getProviders'?{agents:[{agentId:'native',kind:'native',provider:'deepseek',model:'deepseek-flash'}],providers:[]}
      :op==='listCredentials'?{configured:['deepseek'],encrypted:true}
      :op==='getUpdateState'||op==='checkUpdate'?{自动检查:false,状态:{阶段:'idle',当前:'0.0.7'}}
      :op==='listTemporarySessions'?[]
      :op==='listSessions'?[session]
      :op==='subscribeSession'?{sessionId:'owner',kind:'native',revision:0,items:[],terminal:'',terminalTrimmed:false,state:'alive'}
      :op==='getContextUsage'?{bytes:{system:0,tools:0,history:0},model:'deepseek-flash',provider:'deepseek'}
      :op==='listArtifacts'?{artifacts:['old.md','new.md'].map(path=>({path,kind:'other',bornRunId:'r',bornAt:session.createdAt,exists:true})),unknown:[]}
      :op==='readFile'&&path==='old.md'?await held
      :op==='readFile'||op==='readBrowserFile'?content('NEW_PREVIEW')
      :op==='browseDirectory'?directory
      :op==='listBots'?{bots:[]}
      :op==='listMcpServers'?{servers:[],problems:[]}
      :op==='listPlugins'?{plugins:[]}
      :op==='listArchivedSessions'?{sessions:[]}
      :op==='listAnalysisDeliveries'?{supported:false,records:[]}
      :op==='getInterpreters'?{}
      :op==='getAnalysisRoute'||op==='getPlanningContractSource'?{supported:false}
      :[]
    if(['listArtifacts','listAnalysisDeliveries','browseDirectory','readFile','readBrowserFile'].includes(op)) OPERATIONS[op as keyof typeof OPERATIONS].response.parse(data)
    return{ok:true,workbenchProtocolVersion:WORKBENCH_PROTOCOL_VERSION,data,warnings:[]}
  },()=>()=>{},async()=>null)
  const view=render(<App client={client}/>)
  async function locate(path:string){
    await act(async()=>setRightDockTenant('artifacts'))
    fireEvent.click(await screen.findByRole('button',{name:`在文件里定位 ${path}`}))
    await waitFor(()=>expect(reads.some(r=>r.op==='readFile'&&r.path===path)).toBe(true))
  }
  await locate('old.md')
  return{...view,reads,locate,resolve,reject}
}
it.each(['locate','browser'] as const)('a late old preview failure cannot announce an error after a newer %s selection',async next=>{
  const h=await harness()
  if(next==='locate')await h.locate('new.md')
  else fireEvent.click(await screen.findByRole('button',{name:/^new\.md/}))
  await screen.findByRole('heading',{name:'NEW_PREVIEW'})
  await act(async()=>h.reject(Error('OLD_PREVIEW_FAILURE')))
  expect($notes.get().some(n=>n.includes('OLD_PREVIEW_FAILURE'))).toBe(false)
  expect(screen.queryByText(/OLD_PREVIEW_FAILURE/)).toBeNull()
  expect(screen.getByRole('heading',{name:'NEW_PREVIEW'})).toBeTruthy()
})
it('a current preview failure still announces the real error',async()=>{
  const h=await harness()
  await act(async()=>h.reject(Error('CURRENT_PREVIEW_FAILURE')))
  expect($notes.get().some(n=>n.includes('CURRENT_PREVIEW_FAILURE'))).toBe(true)
  expect(screen.getByText(/CURRENT_PREVIEW_FAILURE/)).toBeTruthy()
  expect(screen.queryByText('正在读文件')).toBeNull()
  fireEvent.click(screen.getByRole('button',{name:'重试'}))
  await screen.findByRole('heading',{name:'NEW_PREVIEW'})
  expect(h.reads).toContainEqual({op:'readBrowserFile',path:'/fixture/work/old.md'})
  expect(screen.queryByRole('button',{name:'重试'})).toBeNull()
})
it('a late old preview success cannot overwrite the newer content',async()=>{
  const h=await harness();await h.locate('new.md');await screen.findByRole('heading',{name:'NEW_PREVIEW'})
  await act(async()=>h.resolve(content('OLD_PREVIEW')))
  expect(screen.queryByRole('heading',{name:'OLD_PREVIEW'})).toBeNull()
  expect(screen.getByRole('heading',{name:'NEW_PREVIEW'})).toBeTruthy()
})
