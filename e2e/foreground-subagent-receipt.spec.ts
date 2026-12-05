import {mkdirSync,writeFileSync,readFileSync,readdirSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {parseSessionEntries} from '@earendil-works/pi-coding-agent'
import {test,expect,在项目里开会话,进坞} from './fixtures.js'
import type {TaskReceipt} from '../src/protocol/task-contract.js'
const marker='任务回执（格式/文件检查不等于科学验收）：'
const text=(value:unknown):string=>typeof value==='string'?value:Array.isArray(value)?value.map(b=>b&&typeof b.text==='string'?b.text:'').join('\n'):''
const hash=(file:string)=>createHash('sha256').update(readFileSync(file)).digest('hex')
type Child={id:string;kind:string;epoch:number;resultEpoch:number;result:{receipt:TaskReceipt}}
type State={ownerSessionId:string;children:Child[]}
for(const mode of ['write','read-only','missing-input'] as const)test.describe(mode,()=>{
 test.use({dawnOptions:{gitInit:true,toolCall:{when:'核对前台子任务回执',toolName:'subagent',args:{agent:'writer',task:`ECOAI_TASK_CONTRACT_${mode}`,contract:{submission:'tool',access:mode==='write'?'workspace-write':'read-only',inputs:mode==='missing-input'?['missing.csv']:['in.csv'],outputs:mode==='write'?['results/contract.txt']:[]}}}}})
 test('the foreground tool text and durable Pi toolResult carry the exact host receipt',async({dawn},info)=>{
  let page=dawn.page;const {workspace}=dawn
  mkdirSync(join(workspace,'.dawn/agents'),{recursive:true});writeFileSync(join(workspace,'.dawn/agents/writer.md'),'---\nname: writer\ndescription: isolated foreground contract fixture\ntools: read, write, bash\n---\nUse the frozen contract and submit_task_result.\n')
  const input=join(workspace,'in.csv');writeFileSync(input,'x\n1\n2\n');const inputHash=hash(input)
  await 在项目里开会话(page)
  const owner=(await page.getByRole('tablist',{name:'同一处的会话'}).getByRole('tab',{selected:true}).getAttribute('data-session'))!
  const root=join(workspace,'.dawn/sessions',owner),statePath=join(root,'orchestration/state.json'),state=()=>JSON.parse(readFileSync(statePath,'utf8')) as State
  await page.locator('main.main .composer textarea').fill('核对前台子任务回执');await page.getByRole('button',{name:'发送',exact:true}).click()
  await expect.poll(()=>{try{return state().children.find(c=>c.kind==='subagent')?.result?.receipt.state}catch{return undefined}},{timeout:45000}).toBe(mode==='write'?'accepted':'blocked')
  await expect(page.locator('main.main').getByRole('button',{name:'停止',exact:true})).toHaveCount(0,{timeout:45000})
  const child=state().children.find(c=>c.kind==='subagent')!;expect(child.resultEpoch).toBe(child.epoch)
  const wire=()=>dawn.requests.flatMap(raw=>{
   const body=(raw as {body:{messages:{role:string;content:unknown}[]}}).body
   return body.messages.filter(m=>m.role==='tool').map(m=>text(m.content)).filter(t=>t.includes('## [1] writer：'))
  })
  await expect.poll(()=>wire().length).toBeGreaterThan(0)
  const piDir=join(root,'pi/sessions')
  const persisted=()=>readdirSync(piDir).filter(n=>n.endsWith('.jsonl')).flatMap(n=>parseSessionEntries(readFileSync(join(piDir,n),'utf8'))).flatMap(entry=>{
   if(entry.type!=='message'||entry.message.role!=='toolResult'||entry.message.toolName!=='subagent')return[]
   return[{id:entry.id,content:text(entry.message.content),isError:entry.message.isError}]
  })
  const durable=persisted();expect(durable).toHaveLength(1)
  const body=wire().at(-1)!,output=join(workspace,'results/contract.txt'),outputHash=existsSync(output)?hash(output):null
  await 进坞(page,'团队');await expect(page.getByRole('region',{name:'运行总览',exact:true})).toContainText(mode==='write'?'宿主验收通过':'宿主验收阻塞')
  const evidence={mode,owner,childId:child.id,hostReceipt:child.result.receipt,parentWire:body,persisted:durable[0],inputPreserved:hash(input)===inputHash,outputHash,requests:dawn.requests.length}
  writeFileSync(info.outputPath('foreground-receipt.json'),JSON.stringify(evidence,null,2));writeFileSync(info.outputPath('model-requests.json'),JSON.stringify(dawn.requests,null,2))
  await page.screenshot({path:info.outputPath('foreground-receipt.png')})
  expect(body).toContain(marker);expect(JSON.parse(body.split(marker)[1]!.split('\n')[0]!)).toEqual(child.result.receipt)
  expect(JSON.parse(durable[0]!.content.split(marker)[1]!.split('\n')[0]!)).toEqual(child.result.receipt)
  expect(durable[0]!.isError).toBe(mode!=='write');expect(hash(input)).toBe(inputHash)
  if(mode==='write')expect(readFileSync(output,'utf8')).toBe('contract output\n');else expect(existsSync(output)).toBe(false)
  const resultBefore=JSON.stringify(child.result),requests=dawn.requests.length
  page=await dawn.重开()
  expect((await page.evaluate(sessionId=>window.dawn!.invoke('subscribeSession',{sessionId}),owner)).ok).toBe(true)
  const overview=await page.evaluate(sessionId=>window.dawn!.invoke('getRunOverview',{sessionId}),owner);expect(overview.ok).toBe(true)
  expect((overview.data as {runs:{id:string}[]}).runs.some(r=>r.id===child.id)).toBe(true)
  expect(JSON.stringify(state().children.find(c=>c.id===child.id)!.result)).toBe(resultBefore)
  expect(persisted()).toEqual(durable);expect(hash(input)).toBe(inputHash);expect(existsSync(output)?hash(output):null).toBe(outputHash);expect(dawn.requests.length-requests).toBe(0)
  writeFileSync(info.outputPath('foreground-receipt-restart.json'),JSON.stringify({restarts:1,persistedCount:persisted().length,resultPreserved:true,inputPreserved:true,outputHash,newModelRequests:0},null,2))
 })
})
