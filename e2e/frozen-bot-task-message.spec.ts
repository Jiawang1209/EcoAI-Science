import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import Database from 'better-sqlite3'
import {test,expect,在项目里开会话} from './fixtures.js'
import type {团队} from '../src/team/types.js'

const hash=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex')
const delivered=(path:string,owner:string,count:number)=>{
 const db=new Database(path,{readonly:true})
 try{const rows=db.prepare('SELECT delivered_at FROM bot_results WHERE owner_session_id=?').all(owner) as {delivered_at:string|null}[];return rows.length===count&&rows.every(r=>r.delivered_at!==null)}finally{db.close()}
}
const lastUser=(request:unknown)=>{const messages=(request as {body?:{messages?:{role:string;content:unknown}[]}}).body?.messages??[];const value=messages.findLast(m=>m.role==='user')?.content;return typeof value==='string'?value:JSON.stringify(value??'')}

test.describe('completed fixed scientific workflow',()=>{
 test.use({dawnOptions:{scienceBatch:true,scienceBatchBotExecutors:true}})
 test('public Bot task supplement rejects a frozen scientific team before any persisted change',async({dawn},info)=>{
  const {page,workspace,dbPath}=dawn;writeFileSync(join(workspace,'in.csv'),'x\n1\n2\n3\n4\n5\n')
  await 在项目里开会话(page)
  const owner=(await page.getByRole('tablist',{name:'同一处的会话'}).getByRole('tab',{selected:true}).getAttribute('data-session'))!
  const root=join(workspace,'.dawn/sessions',owner,'teams')
  const read=()=>{try{const id=readFileSync(join(root,'current'),'utf8').trim();return JSON.parse(readFileSync(join(root,id,'team.json'),'utf8')) as 团队}catch{return undefined}}
  await page.evaluate(async()=>{
   for(const [name,role] of [['核查助手','科研数据核查'],['分析助手','科研分析执行'],['审阅助手','科研独立审阅']] as const){
    const r=await window.dawn!.invoke('createBot',{name,role,instructions:'Use frozen scientific contract and submit_task_result; execute real tools.'});if(!r.ok)throw new Error(JSON.stringify(r.error))
   }
  })
  await page.locator('main.main').getByRole('textbox').fill('科研批量验收：用专业 Bot 处理样地 A 和 B，须执行真实工具并由宿主验收。')
  await page.getByRole('button',{name:'发送',exact:true}).click()
  await expect.poll(()=>read()?.scienceBatch?.status,{timeout:45000}).toBe('completed')
  await expect.poll(()=>['applied','conflict'].includes(read()?.pipeline?.routeSync??''),{timeout:15000}).toBe(true)
  await expect.poll(()=>delivered(dbPath,owner,6),{timeout:15000}).toBe(true)
  const original=read()!,task=original.tasks.find(t=>t.contract?.resultType==='model-metrics')!
  expect(task.status).toBe('completed');expect(task.receipt?.state).toBe('accepted');expect(original.finishedAt).toBeUndefined()
  const teamFile=join(root,original.id,'team.json'),paths=[teamFile,...[...new Set(['in.csv',...original.scienceBatch!.items.flatMap(i=>i.definition.outputs),...original.scienceBatch!.summaryOutputs])].map(path=>join(workspace,path))]
  const before=Object.fromEntries(paths.map(path=>[path,hash(path)])),requests=dawn.requests.length
  const response=await page.evaluate(({owner,teamId,taskId})=>window.dawn!.invoke('messageBotTask',{ownerSessionId:owner,teamId,taskId,instruction:'FROZEN_TASK_DIRECTION_MARKER：更换原任务的分析方法'}),{owner,teamId:original.id,taskId:task.id})
  const after=Object.fromEntries(paths.map(path=>[path,hash(path)])),restored=read()!
  writeFileSync(info.outputPath('frozen-message.json'),JSON.stringify({conditions:'actual isolated Electron/Pi/Python; localhost inference; completed fixed batch',owner,teamId:original.id,taskId:task.id,response,before,after,messagesBefore:original.messages.length,messagesAfter:restored.messages.length,requestsAfterCall:dawn.requests.length-requests,originalTask:task,afterTask:restored.tasks.find(t=>t.id===task.id)},null,2))
  await page.screenshot({path:info.outputPath('frozen-message.png')})
  expect(response.ok).toBe(false);expect(response).toMatchObject({error:{message:expect.stringContaining('固定阶段')}})
  expect(after).toEqual(before);expect(restored.messages).toEqual(original.messages);expect(restored.tasks).toEqual(original.tasks)
  expect(dawn.requests.length-requests).toBe(0)
 })
})

test('ordinary Bot task supplement reaches the real member model without rerunning its completed task',async({dawn},info)=>{
 const {page,workspace,dbPath}=dawn;writeFileSync(join(workspace,'ordinary-input.txt'),'preserve ordinary input\n')
 await 在项目里开会话(page)
 const owner=(await page.getByRole('tablist',{name:'同一处的会话'}).getByRole('tab',{selected:true}).getAttribute('data-session'))!
 const created=await page.evaluate(()=>window.dawn!.invoke('createBot',{name:'普通助手',role:'一般补充',instructions:'Respond to each actual instruction.'}));expect(created.ok).toBe(true)
 const botId=(created.data as {bot:{id:string}}).bot.id
 const dispatched=await page.evaluate(({owner,botId})=>window.dawn!.invoke('dispatchBotTask',{ownerSessionId:owner,botId,requestId:'ordinary-baseline',instruction:'ORDINARY_BASELINE_MARKER'}),{owner,botId});expect(dispatched.ok).toBe(true)
 const {teamId,taskId}=dispatched.data as {teamId:string;taskId:string},file=join(workspace,'.dawn/sessions',owner,'teams',teamId,'team.json')
 const read=()=>JSON.parse(readFileSync(file,'utf8')) as 团队
 await expect.poll(()=>read().tasks.find(t=>t.id===taskId)?.status,{timeout:30000}).toBe('completed')
 await expect.poll(()=>delivered(dbPath,owner,1),{timeout:15000}).toBe(true)
 const original=read(),member=original.members.find(m=>m.botId===botId)!,requests=dawn.requests.length
 expect(original.pipeline).toBeUndefined();expect(original.approvedPlan).toBeUndefined()
 const marker='ORDINARY_SUPPLEMENTARY_DIRECTION_MARKER'
 const response=await page.evaluate(({owner,teamId,taskId,marker})=>window.dawn!.invoke('messageBotTask',{ownerSessionId:owner,teamId,taskId,instruction:marker}),{owner,teamId,taskId,marker});expect(response.ok).toBe(true)
 await expect.poll(()=>dawn.requests.slice(requests).some(r=>lastUser(r).includes(marker)),{timeout:15000}).toBe(true)
 await expect.poll(()=>{const current=read().members.find(m=>m.botId===botId)!;return current.status==='idle'&&current.turns===member.turns+1},{timeout:15000}).toBe(true)
 const after=read(),forwarded=dawn.requests.slice(requests).filter(r=>lastUser(r).includes(marker))
 const record={owner,teamId,taskId,response,turnsBefore:member.turns,turnsAfter:after.members.find(m=>m.botId===botId)!.turns,originalTasks:original.tasks,afterTasks:after.tasks,message:after.messages.find(m=>m.content===marker),forwardedModelRequests:forwarded.length,inputPreserved:readFileSync(join(workspace,'ordinary-input.txt'),'utf8')==='preserve ordinary input\n'}
 writeFileSync(info.outputPath('ordinary-message.json'),JSON.stringify(record,null,2));await page.screenshot({path:info.outputPath('ordinary-message.png')})
 expect(after.tasks).toEqual(original.tasks);expect(record.message?.deliveredAt).toBeDefined();expect(record.inputPreserved).toBe(true)
})
