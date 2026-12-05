import {expect,it,vi} from 'vitest'
import {act,fireEvent,render,screen,within} from '@testing-library/react'
import {App} from '../../src/ui/App.js'
import {createClient} from '../../src/ui/client.js'
import {OPERATIONS,WORKBENCH_PROTOCOL_VERSION,type SessionSummary} from '../../src/protocol/index.js'
import {setActiveProjectId,setActiveSessionId} from '../../src/ui/state/view.js'
import {setRightDockOpen,setRightDockTenant} from '../../src/ui/state/right-dock.js'
import {showWorkbench} from '../../src/ui/state/app-page.js'
import {记跳过} from '../../src/ui/setup-wizard.js'
import {清洗记忆,立刻写完} from '../../src/ui/state/files-memory.js'
vi.mock('../../src/ui/terminal.js',()=>({TerminalPane:()=> <div/>}))
const root='/fixture/work',time='2026-12-05T00:00:00Z'
const cases=[
 {name:'absolute file',selected:`${root}/out/result.md`,remove:'out/result.md',clear:true},
 {name:'absolute descendant',selected:`${root}/out/result.md`,remove:'out',clear:true},
 {name:'relative file',selected:'out/result.md',remove:'out/result.md',clear:true},
 {name:'relative descendant',selected:'out/result.md',remove:'out',clear:true},
 {name:'absolute prefix sibling',selected:`${root}/out2/sibling.md`,remove:'out',clear:false},
 {name:'other file',selected:`${root}/out/result.md`,remove:'out2/sibling.md',clear:false},
 {name:'failed deletion',selected:`${root}/out/result.md`,remove:'out/result.md',clear:false,fail:true},
]
for(const spec of cases)it(`deletion compares a normalized selection: ${spec.name}`,async()=>{
  立刻写完();记跳过(true);showWorkbench();setActiveProjectId('p');setActiveSessionId('owner');setRightDockOpen(true);setRightDockTenant('files')
  const memory={selected:spec.selected,directory:root,expanded:['','out','out2']}
  expect(清洗记忆(memory).selected).toBe(spec.selected)
  localStorage.setItem(`dawn.files.本机:p:${root}.memory`,JSON.stringify(memory))
  const calls:{op:string;request:unknown}[]=[],deleted=new Set<string>()
  const session:SessionSummary={sessionId:'owner',projectId:'p',agentId:'native',kind:'native',state:'alive',createdAt:time,pinned:false,sortOrder:1}
  const entries=(path:string)=>{
    const rel=path===root?'':path.slice(root.length+1)
    const all=rel===''?[['out','dir'],['out2','dir']]:rel==='out'?[['result.md','file']]:[['sibling.md','file']]
    return all.filter(([name])=>!deleted.has([rel,name].filter(Boolean).join('/'))).map(([name,kind])=>({name,kind,modifiedAt:time}))
  }
  const client=createClient(async(op,request)=>{
    calls.push({op,request});const path=(request as {path?:string}).path??root
    if(op==='deletePath'){
      if(spec.fail)throw Error('SYNTHETIC_DELETE_REFUSED')
      deleted.add(path)
    }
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
      :op==='readFile'||op==='readBrowserFile'?{kind:'text',mediaType:'text/markdown',text:'# SELECTED_PREVIEW',bytes:18}
      :op==='browseDirectory'?{path,parentPath:'/fixture',projectPath:root,entries:entries(path),ignored:0,omitted:0}
      :op==='pathInfo'?{directory:true,files:1,bytes:18,counted:'complete'}
      :op==='deletePath'?{trashed:true}
      :op==='listBots'?{bots:[]}
      :op==='listMcpServers'?{servers:[],problems:[]}
      :op==='listPlugins'?{plugins:[]}
      :op==='listArchivedSessions'?{sessions:[]}
      :op==='listAnalysisDeliveries'?{supported:false,records:[]}
      :op==='getInterpreters'?{}
      :op==='getAnalysisRoute'||op==='getPlanningContractSource'?{supported:false}
      :[]
    if(['browseDirectory','readFile','readBrowserFile','pathInfo','deletePath'].includes(op)) OPERATIONS[op as keyof typeof OPERATIONS].response.parse(data)
    return{ok:true,workbenchProtocolVersion:WORKBENCH_PROTOCOL_VERSION,data,warnings:[]}
  },()=>()=>{},async()=>null)
  render(<App client={client}/>)
  await screen.findByRole('heading',{name:'SELECTED_PREVIEW'})
  expect(calls).toContainEqual({op:spec.selected.startsWith('/')?'readBrowserFile':'readFile',request:{sessionId:'owner',path:spec.selected}})
  const isDir=spec.remove==='out',name=spec.remove.split('/').at(-1)!
  fireEvent.click(await screen.findByRole('button',{name:`${isDir?'目录':'文件'}操作：${name}`}))
  fireEvent.click(await screen.findByRole('menuitem',{name:'删除'}))
  const dialog=await screen.findByRole('dialog')
  await act(async()=>{fireEvent.click(within(dialog).getByRole('button',{name:'移到废纸篓'}));await Promise.resolve()})
  expect(calls).toContainEqual({op:'deletePath',request:{projectId:'p',path:spec.remove}})
  expect(deleted.has(spec.remove)).toBe(!spec.fail)
  if(spec.clear)expect(screen.queryByRole('heading',{name:'SELECTED_PREVIEW'})).toBeNull()
  else expect(screen.getByRole('heading',{name:'SELECTED_PREVIEW'})).toBeTruthy()
  if(spec.fail)expect(screen.getByText(/SYNTHETIC_DELETE_REFUSED/)).toBeTruthy()
})
