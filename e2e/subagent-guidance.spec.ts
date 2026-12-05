/** Actual model-facing registration; localhost decisions do not prove model adherence. */
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {test,expect,在项目里开会话} from './fixtures.js'
type Schema={properties?:Record<string,Schema>;minimum?:number;maximum?:number}
type ModelTool={function?:{name:string;description?:string;parameters?:Schema}}
type Request={body?:{tools?:ModelTool[]}}
const clauses={
 contractFields:'可选 contract 指定 inputs、outputs、access',
 hostAcceptance:'最终 JSON 回执由宿主按真实证据和文件验收，默认只读',
 chainGate:'未通过验收不会继续 chain',
 handoffFields:'handoff:{recentMessages:1..8,messageIds?,routeStepId?,acceptedChildIds?}',
 sourceDiscovery:'先用 subagent_context_sources 查正文及历史引用 ID',
 messageSelection:'不指定 messageIds 时取最近正文，最多 16 KiB',
 frozenBoundary:'宿主冻结来源与指纹，不复制工具原文、思考或权限',
 historicalBoundary:'历史产物版本未再次核验，路线记录不代表批准',
 modePlacement:'single 放顶层，parallel/chain 放各项',
 scienceBoundary:'科研契约和独立审阅不接受此快照',
 snapshotReuse:'续问复用原快照',
}
test('sends contract and evidence-handoff guidance in the actual model tool definition',async({dawn},info)=>{
 const {page,workspace}=dawn
 mkdirSync(join(workspace,'.dawn/agents'),{recursive:true})
 writeFileSync(join(workspace,'.dawn/agents/guidance-reader.md'),'---\nname: guidance-reader\ndescription: private registration reader\ntools: read\n---\nRead only.\n')
 await 在项目里开会话(page)
 await page.locator('main.main .composer textarea').fill('检查当前派单工具说明，简单确认收到。')
 await page.getByRole('button',{name:'发送',exact:true}).click()
 const registration=()=>{
  for(const [index,request]of (dawn.requests as Request[]).entries()){
   const tools=request.body?.tools,tool=tools?.find(t=>t.function?.name==='subagent')?.function
   if(tool)return{index,tool,contextSources:tools?.find(t=>t.function?.name==='subagent_context_sources')?.function}
  }
  return undefined
 }
 await expect.poll(()=>registration()?.tool).toBeTruthy()
 await expect(page.locator('main.main')).toContainText('假模型已应答')
 await expect(page.locator('main.main').getByRole('button',{name:'停止',exact:true})).toHaveCount(0)
 const actual=registration()!,description=actual.tool.description??'',properties=actual.tool.parameters?.properties
 const coverage=Object.fromEntries(Object.entries(clauses).map(([name,text])=>[name,description.includes(text)]))
 writeFileSync(info.outputPath('model-registration.json'),JSON.stringify({actualElectron:true,localhostInference:true,modelAdherenceProven:false,...actual,coverage},null,2))
 // These capabilities already existed on the old product; the regression is its missing prose.
 expect(actual.contextSources?.name).toBe('subagent_context_sources')
 expect(Object.keys(properties?.contract?.properties??{})).toEqual(expect.arrayContaining(['inputs','outputs','access']))
 expect(Object.keys(properties?.handoff?.properties??{})).toEqual(expect.arrayContaining(['recentMessages','messageIds','routeStepId','acceptedChildIds']))
 expect(properties?.handoff?.properties?.recentMessages).toMatchObject({minimum:1,maximum:8})
 expect(description).toContain('guidance-reader')
 expect(coverage.snapshotReuse).toBe(true)
 for(const [name,present]of Object.entries(coverage))expect.soft(present,`actual API guidance: ${name}`).toBe(true)
})
