import {expect,it,vi} from "vitest"
import {render,screen,fireEvent,within,waitFor} from "@testing-library/react"
import {BotCollaboration} from "../../src/ui/bot-collaboration.js"
import type {TeamSnapshot} from "../../src/protocol/index.js"
const team={id:"t",captainSessionId:"main",name:"协作分析",goal:"保留原始数据，分析并绘图",members:[{name:"stats",botId:"s",status:"idle"}],tasks:[{id:"t1",subject:"分析",assignee:"stats",status:"completed",attemptId:"a",attempt:1,updatedAt:2,dependencies:[],artifacts:["/w/figure.svg"]}],conversation:[{id:"result:t1:a",role:"bot",botId:"s",from:"stats",kind:"result",content:"已返回分析；仍需复核。",createdAt:2}],messages:[],taskSeq:1} as unknown as TeamSnapshot
it("defaults to overview; result and recipient selection are independent; delivery previews close",async()=>{
 const read=vi.fn(async()=>({kind:"image" as const,mediaType:"image/svg+xml",base64:"PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4=",bytes:41}))
 render(<BotCollaboration team={team} ownerSessionId="main" bots={[{id:"s",name:"统计助手"}]} onView={async()=>{}} onSend={async()=>{}} readArtifact={read}/>)
 expect(screen.queryByRole("log")).toBeNull()
 const row=screen.getByRole("group",{name:"团队成员"})
 expect(row.textContent).toContain("任务已返回");expect(row.textContent).toContain("可接新任务")
 fireEvent.change(screen.getByLabelText("给团队发消息"),{target:{value:"尚未发送"}})
 fireEvent.click(within(row).getByRole("button",{name:"查看统计助手的结果"}))
 expect(within(screen.getByRole("region",{name:"成员结果"})).getByText("已返回分析；仍需复核。")).toBeTruthy()
 expect((screen.getByLabelText("发言对象") as HTMLSelectElement).value).toBe("")
 fireEvent.click(screen.getByRole("button",{name:"查看交付文件"}))
 fireEvent.click(screen.getByRole("button",{name:"查看产物：figure.svg"}))
 expect(screen.queryByRole("button",{name:"查看产物：figure.svg"})).toBeNull()
 await screen.findByRole("button",{name:"收起预览"})
 await vi.waitFor(()=>expect(read).toHaveBeenCalledWith("/w/figure.svg"))
 fireEvent.click(await screen.findByRole("button",{name:"收起预览"}))
 expect(screen.queryByRole("region",{name:"预览：/w/figure.svg"})).toBeNull()
 expect(document.activeElement).toBe(screen.getByRole("button",{name:"查看产物：figure.svg"}))
 expect((screen.getByLabelText("给团队发消息") as HTMLTextAreaElement).value).toBe("尚未发送")
})
it("text-only task output remains readable without a manufactured file or scientific pass",()=>{
 render(<BotCollaboration team={{...team,conversation:[],tasks:[{...team.tasks[0]!,output:"仅返回方法限制，尚未计算。",artifacts:[]}]}} ownerSessionId="main" bots={[{id:"s",name:"统计助手"}]} onView={async()=>{}}/>)
 fireEvent.click(screen.getByRole("button",{name:"查看统计助手的结果"}))
 expect(screen.getByText("仅返回方法限制，尚未计算。")).toBeTruthy()
 expect(screen.queryByText("审查通过")).toBeNull()
 fireEvent.click(screen.getByRole("button",{name:"查看交付文件"}))
 expect(screen.queryByRole("button",{name:/查看产物/})).toBeNull()
})
it("retrying a task invalidates old deliveries and reloads a reused path only for the new completed attempt",async()=>{
 const read=vi.fn(async()=>({kind:"text" as const,text:"result",mediaType:"text/plain",bytes:6}))
 const props={team,ownerSessionId:"main",bots:[{id:"s",name:"统计助手"}],onView:async()=>{},readArtifact:read}
 const view=render(<BotCollaboration {...props}/>)
 fireEvent.click(screen.getByRole("button",{name:/查看交付 ·/}))
 fireEvent.click(screen.getByRole("button",{name:"查看产物：figure.svg"}))
 await waitFor(()=>expect(read).toHaveBeenCalledTimes(1))
 const retry={...team,tasks:[{...team.tasks[0]!,status:"in_progress" as const,attempt:2,attemptId:"b",artifacts:[]}]}
 view.rerender(<BotCollaboration {...props} team={retry}/>)
 expect(screen.queryByRole("button",{name:"收起预览"})).toBeNull()
 expect(screen.queryByRole("button",{name:"查看产物：figure.svg"})).toBeNull()
 view.rerender(<BotCollaboration {...props} team={{...retry,tasks:[{...retry.tasks[0]!,status:"completed",artifacts:["/w/figure.svg"]}]}}/>)
 await waitFor(()=>expect(read).toHaveBeenCalledTimes(2))
 view.rerender(<BotCollaboration {...props} ownerSessionId="other"/>)
 expect(screen.queryByRole("button",{name:"收起预览"})).toBeNull()
})
it("task supplements and their failure survive file navigation without changing the team recipient",async()=>{
 const message=vi.fn(async()=>{throw Error("补充失败")})
 render(<BotCollaboration team={team} ownerSessionId="main" bots={[{id:"s",name:"统计助手"}]} onView={async()=>{}} onTaskView={()=>{}} onTaskStop={async()=>{}} onTaskMessage={message}/>)
 fireEvent.click(screen.getByRole("button",{name:"查看统计助手的结果"}))
 fireEvent.click(screen.getByRole("button",{name:"补充要求"}))
 fireEvent.change(screen.getByLabelText("补充要求"),{target:{value:"补充诊断"}})
 fireEvent.click(screen.getByRole("button",{name:"提交补充"}))
 await screen.findByText("补充失败")
 fireEvent.click(screen.getByRole("button",{name:"查看交付文件"}))
 fireEvent.click(screen.getByRole("button",{name:"返回"}))
 expect((screen.getByLabelText("补充要求") as HTMLTextAreaElement).value).toBe("补充诊断")
 expect(screen.getByRole("alert").textContent).toBe("补充失败")
 expect(message).toHaveBeenCalledWith("t1","补充诊断")
})

let scienceSequence = 0
const pipeline = (patch: Partial<NonNullable<TeamSnapshot['pipeline']>> = {}): NonNullable<TeamSnapshot['pipeline']> => ({
 version:1,requestId:'science',status:'completed',stage:'review',round:1,maxRevisions:1,currentTaskId:'t1',taskIds:['t1'],stateRevision:3,startedAt:1,updatedAt:2,routeSync:'applied',route:{routeId:'route',revision:1,stepId:'s'},...patch,
})
function scienceTeam(patch: Partial<TeamSnapshot> = {}): TeamSnapshot {
 return {...team,id:`science-overview-${++scienceSequence}`,conversation:[],tasks:[{...team.tasks[0]!,artifacts:[]}],...patch}
}
function showScience(value: TeamSnapshot) {
 const props={team:value,ownerSessionId:'main',bots:[{id:'s',name:'统计助手'}],onView:async()=>{}}
 return {props,...render(<BotCollaboration {...props}/>)}
}

it.each([
 ['interrupted','已中断，待核对恢复'],['completed','交付检查通过'],['blocked','受阻'],
] as const)('shows the host pipeline %s state in the Bot overview', (status,label) => {
 showScience(scienceTeam({pipeline:pipeline({status,reason:'核对既有结果'})}))
 const summary=within(screen.getByRole('region',{name:'团队进展摘要'}))
 const statusText=summary.getByRole('status').textContent
 expect(statusText).toContain(label);expect(statusText).toContain('审阅');expect(statusText).toContain('修正 1/1');expect(statusText).toContain('核对既有结果')
 expect(summary.getByText(/任务已返回/)).toBeTruthy()
})

it.each([
 ['pending','正在核验内容与写回路线'],['conflict','内容或路线版本冲突，结果待核对合并'],
] as const)('keeps the completed pipeline route %s qualification visible', (routeSync,label) => {
 showScience(scienceTeam({pipeline:pipeline({routeSync})}))
 expect(within(screen.getByRole('region',{name:'团队进展摘要'})).getByRole('status').textContent).toContain(label)
})

it('shows reuse decisions and retained source identity without charging historical usage again',()=>{
 const source={teamId:'pipeline-'+'a'.repeat(24),stateRevision:3,itemId:'a'}
 const batch={version:1,template:{id:'tabular-ecology',version:1},status:'completed',stateRevision:5,index:1,total:2,completed:2,summaryOutputs:['summary.json','summary.md'],items:[
  {id:'a',label:'样地 A',status:'completed',outputs:['old/result.json'],reuse:{mode:'reused',reason:'完整历史证明通过',source}},
  {id:'b',label:'样地 B',status:'completed',reuse:{mode:'rerun',reason:'历史项受阻'}},
 ]} satisfies NonNullable<TeamSnapshot['scienceBatch']>
 const base={...team.tasks[0]!,artifacts:[],observation:{elapsedMs:1,submissionAttempts:1,invalidSubmissions:0,usage:{input:1,output:2,cacheRead:3,cacheWrite:4}}}
 showScience(scienceTeam({pipeline:pipeline({taskIds:['historical','fresh']}),scienceBatch:batch,tasks:[
  {...base,id:'historical',subject:'历史任务',reusedFrom:source,observation:{...base.observation,usage:{input:1000,output:1000,cacheRead:0,cacheWrite:0}}},
  {...base,id:'fresh',subject:'本次任务'},
 ]}))
 const summary=within(screen.getByRole('region',{name:'团队进展摘要'})),reuse=within(summary.getByRole('region',{name:'本次复用与重跑'}))
 expect(reuse.getByText('本次：复用 1 项，重跑 1 项')).toBeTruthy()
 expect(reuse.getByText(/本次未重新分析/)).toBeTruthy();expect(reuse.getByText('样地 A：复用历史结果')).toBeTruthy()
 expect(reuse.getByText(source.teamId)).toBeTruthy();expect(reuse.getByText(source.teamId).closest('details')!.textContent).toContain('版本 3 · 项 a');expect(reuse.getByText('old/result.json')).toBeTruthy()
 expect(summary.getByRole('status').textContent).toContain('可见 token 10')
 expect(summary.getByRole('status').textContent).not.toContain('2010')
})

it('shows actual host acceptance values and labels historical proofs separately',()=>{
 const source={teamId:'pipeline-'+'a'.repeat(24),stateRevision:3,itemId:'a'}
 const tasks=(['passed','blocked'] as const).map((state,index)=>({...team.tasks[0]!,id:`host-${index}`,subject:index?'当前阻塞':'历史验收',status:index?'failed' as const:'completed' as const,artifacts:[],...(index?{}:{reusedFrom:source}),receipt:{version:1 as const,state:index?'blocked' as const:'accepted' as const,summary:'host receipt',deliverables:[],acceptance:{version:1 as const,ruleVersion:1 as const,specHash:'b'.repeat(64),state,numericChecked:true,files:[{path:'out.csv',sha256:'a'.repeat(64),bytes:7}],checks:[{id:'numeric.mean',state,expected:'3',actual:index?'999':'3'}]}}}))
 showScience(scienceTeam({pipeline:pipeline({status:'blocked'}),tasks}))
 const host=within(within(screen.getByRole('region',{name:'团队进展摘要'})).getByRole('region',{name:'宿主验收'}))
 expect(host.getByText(/宿主验收：1 项通过，1 项受阻/)).toBeTruthy()
 expect(host.getByText('历史验收').closest('summary')!.textContent).toContain('历史证明（本次未执行）')
 const blocked=host.getByText('当前阻塞').closest('details')!
 expect(within(blocked).getByText(/均值核验/).textContent).toContain('期望 3，实际 999')
 expect(host.getAllByText('a'.repeat(64))).toHaveLength(2)
})

it('keeps ordinary text tasks free of scientific status cards',()=>{
 showScience(scienceTeam())
 const summary=within(screen.getByRole('region',{name:'团队进展摘要'}))
 expect(summary.queryByRole('status')).toBeNull()
 expect(summary.queryByRole('region',{name:'宿主验收'})).toBeNull()
 expect(summary.queryByRole('region',{name:'本次复用与重跑'})).toBeNull()
 expect(summary.getByText(/任务已返回/)).toBeTruthy()
})

it('does not retain another owner’s scientific overview',()=>{
 const view=showScience(scienceTeam({pipeline:pipeline()}))
 expect(screen.getByRole('region',{name:'团队进展摘要'}).contains(screen.getByRole('status'))).toBe(true)
 view.rerender(<BotCollaboration {...view.props} ownerSessionId="other"/>)
 expect(screen.queryByRole('region',{name:'团队进展摘要'})).toBeNull()
 expect(screen.queryByRole('status')).toBeNull()
})
