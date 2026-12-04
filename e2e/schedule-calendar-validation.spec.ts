import {readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {test,expect,用某个agent开一段,等进了对话} from './fixtures.js'

test('public schedule creation and replacement reject ambiguous calendars without changing saved facts',async({dawn},info)=>{
 const {page,workspace}=dawn
 const input=join(workspace,'schedule-input.txt');writeFileSync(input,'preserve schedule input\n')
 const receipt=await page.evaluate(async workspace=>{
  const invoke=async(op:string,req:unknown)=>window.dawn!.invoke(op,req)
  const providers=await invoke('getProviders',{});if(!providers.ok)throw new Error(JSON.stringify(providers.error))
  const agentId=(providers.data as {agents:{agentId:string;kind:string}[]}).agents.find(a=>a.kind==='native')!.agentId
  const create=(name:string,schedule:unknown)=>invoke('createSchedule',{name,prompt:'future calendar fixture',workspace,agentId,schedule,permission:'deny-risky'})
  const good=await create('explicit offset',{kind:'once',at:'2099-12-01T08:00:00+08:00',timeZone:'America/New_York'})
  if(!good.ok)throw new Error(JSON.stringify(good.error))
  const dateOnly=await create('UTC date',{kind:'once',at:'2099-12-02',timeZone:'Asia/Shanghai'})
  const bad=[
   {kind:'once',at:'2099-02-30T08:00:00Z',timeZone:'UTC'},
   {kind:'once',at:'2099-12-01T08:00:00',timeZone:'Asia/Shanghai'},
   {kind:'once',at:'Tue, 1 Dec 2099 08:00:00 GMT',timeZone:'UTC'},
   {kind:'interval',everyMinutes:30,anchor:'2099-02-30',timeZone:'UTC'},
   {kind:'interval',everyMinutes:1e12,anchor:'2099-12-01T08:00:00Z',timeZone:'UTC'},
   {kind:'everyDays',everyDays:2,start:'2099-02-30',time:'08:00',timeZone:'UTC'},
   {kind:'everyDays',everyDays:1e9,start:'2099-12-01',time:'08:00',timeZone:'UTC'},
  ]
  const rejected=[];for(const [index,schedule] of bad.entries())rejected.push({schedule,response:await create('invalid-'+index,schedule)})
  const id=(good.data as {id:string}).id
  const update=await invoke('updateSchedule',{id,schedule:{kind:'once',at:'2099-02-29T08:00:00Z',timeZone:'UTC'}})
  const listed=await invoke('listSchedules',{});if(!listed.ok)throw new Error(JSON.stringify(listed.error))
  return{good,dateOnly,rejected,update,listed:listed.data}
 },workspace)
 writeFileSync(info.outputPath('calendar-public.json'),JSON.stringify({...receipt,inputsPreserved:readFileSync(input,'utf8')==='preserve schedule input\n',modelRequests:dawn.requests.length},null,2))
 await page.screenshot({path:info.outputPath('calendar-public.png')})
 expect(receipt.rejected.map(r=>r.response.ok)).toEqual(Array(7).fill(false))
 expect(receipt.update.ok).toBe(false);expect(receipt.dateOnly.ok).toBe(true)
 expect(receipt.good.data).toMatchObject({revision:1,nextAt:'2099-12-01T00:00:00.000Z'})
 expect(receipt.dateOnly.data).toMatchObject({nextAt:'2099-12-02T00:00:00.000Z'})
 const listed=(receipt.listed as {schedules:{id:string;revision:number;schedule:unknown}[]}).schedules
 expect(listed).toHaveLength(2)
 expect(listed.find(s=>s.id===(receipt.good.data as {id:string}).id)).toMatchObject({revision:1,schedule:{at:'2099-12-01T08:00:00+08:00'}})
 expect(readFileSync(input,'utf8')).toBe('preserve schedule input\n');expect(dawn.requests).toHaveLength(0)
})

const agent=resolve('scripts/fake-acp-agent.mjs')
test.describe('real ACP to MCP calendar contract',()=>{
 test.use({dawnOptions:{providersYaml:`agents:
  claude-acp:
    kind: acp
    command: node
    args: ["${agent}"]
    capabilities: [chat, exec]
`,env:{FAKE_ACP_CALL_MCP:'1',FAKE_ACP_SCHEDULE:'offset through MCP',FAKE_ACP_SCHEDULE_AT:'2099-12-01T08:00:00+08:00',FAKE_ACP_REPORT_SCHEDULE_SCHEMA:'1'}}})
 test('Agent receives explicit-offset guidance over the actual tool wire and creates the exact instant',async({dawn},info)=>{
  const {page}=dawn
  await page.locator('.perm-pill-trigger').first().click();await page.getByRole('menuitemradio',{name:/^自动拦截/}).click()
  await 用某个agent开一段(page,/claude-acp/);await 等进了对话(page)
  await page.getByPlaceholder(/输入问题/).fill('按明确偏移建立一次未来任务');await page.getByRole('button',{name:'发送',exact:true}).click()
  const output=page.getByText(/【MCP 结果】/).last();await expect(output).toContainText('计划工具END',{timeout:30000})
  const text=await output.innerText(),wire=JSON.parse(text.split('计划工具JSON=')[1]!.split(' 计划工具END')[0]!) as {name:string;description:string;inputSchema:{properties:{at:{description:string};kind:{enum:string[]}}}}
  const response=await page.evaluate(()=>window.dawn!.invoke('listSchedules',{}));expect(response.ok).toBe(true)
  writeFileSync(info.outputPath('calendar-mcp.json'),JSON.stringify({wire,response,modelRequests:dawn.requests.length},null,2));await page.screenshot({path:info.outputPath('calendar-mcp.png')})
  expect(wire.name).toBe('dawn_schedule_create')
  expect(wire.inputSchema.properties.at.description).toMatch(/UTC/)
  expect(wire.inputSchema.properties.at.description).toMatch(/Z.*偏移/)
  const example=wire.inputSchema.properties.at.description.match(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}/)?.[0]
  expect(example).toBeTruthy();expect(Number.isFinite(Date.parse(example!))).toBe(true)
  expect(wire.description).not.toContain('四选一');expect(wire.inputSchema.properties.kind.enum).toHaveLength(6)
  const rows=(response.data as {schedules:{id:string;status:string;schedule:unknown}[]}).schedules
  expect(rows).toHaveLength(1);expect(rows[0]).toMatchObject({status:'paused',schedule:{kind:'once',at:'2099-12-01T08:00:00+08:00'}})
  const resumed=await page.evaluate(id=>window.dawn!.invoke('updateSchedule',{id,status:'active'}),rows[0]!.id)
  expect(resumed.ok).toBe(true);expect(resumed.data).toMatchObject({nextAt:'2099-12-01T00:00:00.000Z'})
  writeFileSync(info.outputPath('calendar-mcp.json'),JSON.stringify({wire,response,resumed,modelRequests:dawn.requests.length},null,2))
  expect(dawn.requests).toHaveLength(0)
 })
})
