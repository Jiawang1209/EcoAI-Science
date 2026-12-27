import {expect,it,vi} from 'vitest'
import {act,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {App} from '../../src/ui/App.js'
import {createClient} from '../../src/ui/client.js'
import {OPERATIONS,WORKBENCH_PROTOCOL_VERSION,type SessionSummary} from '../../src/protocol/index.js'
import {setActiveProjectId,setActiveSessionId} from '../../src/ui/state/view.js'
import {setRightDockOpen,setRightDockTenant} from '../../src/ui/state/right-dock.js'
import {showWorkbench} from '../../src/ui/state/app-page.js'
import {记跳过} from '../../src/ui/setup-wizard.js'
import {清洗记忆,立刻写完} from '../../src/ui/state/files-memory.js'
vi.mock('../../src/ui/terminal.js',()=>({TerminalPane:()=> <div/>}))
// CodeMirror asks for browser text geometry. The real dimensions are exercised in Electron.
Object.defineProperties(Range.prototype, {
  getClientRects: { configurable: true, value: () => [] },
  getBoundingClientRect: { configurable: true, value: () => new DOMRect() },
})
const root='/fixture/work',time='2026-12-05T00:00:00Z'
for(const ratio of [.2,.5])it(`editor opening and resizing leave the saved file pane ratio intact: ${ratio}`,async()=>{
  Object.defineProperty(window,'innerWidth',{configurable:true,value:1080})
  localStorage.setItem('dawn.global.workbench-proportions',JSON.stringify({dock:ratio}))
  立刻写完();记跳过(true);showWorkbench();setActiveProjectId('p');setActiveSessionId('owner');setRightDockOpen(true);setRightDockTenant('files')
  localStorage.setItem(`dawn.files.本机:p:${root}.memory`,JSON.stringify({selected:'analysis.py',directory:root,expanded:['']}))
  const session:SessionSummary={sessionId:'owner',projectId:'p',agentId:'native',kind:'native',state:'alive',createdAt:time,pinned:false,sortOrder:1}
  const client=createClient(async(op)=>{
    const data=op==='getCapabilities'?{workbenchProtocolVersion:WORKBENCH_PROTOCOL_VERSION,operations:Object.keys(OPERATIONS),entityTypes:[],maxPageSize:200,readOnly:false}
      :op==='listProjects'?[{projectId:'p',name:'fixture',workspace:root,createdAt:time,totalRunCount:0,totalSessionCount:1,unresolvedProblemCount:0}]
      :op==='getProviders'?{agents:[{agentId:'native',kind:'native',provider:'deepseek',model:'deepseek-flash'}],providers:[]}
      :op==='listCredentials'?{configured:['deepseek'],encrypted:true}
      :op==='getUpdateState'||op==='checkUpdate'?{自动检查:false,状态:{阶段:'idle',当前:'0.0.7'}}
      :op==='listTemporarySessions'?[]
      :op==='listSessions'?[session]
      :op==='subscribeSession'?{sessionId:'owner',kind:'native',revision:0,items:[],terminal:'',terminalTrimmed:false,state:'alive'}
      :op==='getContextUsage'?{bytes:{system:0,tools:0,history:0},model:'deepseek-flash',provider:'deepseek'}
      :op==='listArtifacts'?{artifacts:[],unknown:[]}
      :op==='readFile'?{kind:'text',mediaType:'text/x-python',text:'print(42)\n',bytes:10}
      :op==='readCodeDocument'?{path:`${root}/analysis.py`,text:'print(42)\n',version:'a'.repeat(64)}
      :op==='browseDirectory'?{path:root,parentPath:'/fixture',projectPath:root,entries:[{name:'analysis.py',kind:'file',modifiedAt:time}],ignored:0,omitted:0}
      :op==='listBots'?{bots:[]}
      :op==='listMcpServers'?{servers:[],problems:[]}
      :op==='listPlugins'?{plugins:[]}
      :op==='listArchivedSessions'?{sessions:[]}
      :op==='listAnalysisDeliveries'?{supported:false,records:[]}
      :op==='getInterpreters'?{}
      :op==='getAnalysisRoute'||op==='getPlanningContractSource'?{supported:false}
      :[]
    if(['readFile','readCodeDocument','browseDirectory','subscribeSession'].includes(op)) OPERATIONS[op as keyof typeof OPERATIONS].response.parse(data)
    return{ok:true,workbenchProtocolVersion:WORKBENCH_PROTOCOL_VERSION,data,warnings:[]}
  },()=>()=>{},async()=>null)
  render(<App client={client}/>)
  fireEvent.click(await screen.findByRole('button',{name:'编辑脚本'}))
  await screen.findByRole('region',{name:'代码编辑区'})
  const proportions = () => JSON.parse(localStorage.getItem('dawn.global.workbench-proportions')!)
  const width = () => document.querySelector<HTMLElement>('[style*="--dawn-dock-w"]')?.style.getPropertyValue('--dawn-dock-w')
  expect(proportions()).toEqual({dock:ratio})
  expect(width()).toBe('374px')
  act(()=>{Object.defineProperty(window,'innerWidth',{configurable:true,value:1920});window.dispatchEvent(new Event('resize'))})
  await waitFor(()=>expect(width()).toBe('744px'))
  act(()=>setRightDockTenant('files'))
  await waitFor(()=>expect(width()).toBe(ratio === .2 ? '384px' : '960px'))
  expect(proportions()).toEqual({dock:ratio})
})
