import {existsSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {test,expect,CANNED_REPLY} from './fixtures.js'
import type {TranscriptItem} from '../src/protocol/index.js'
test.use({dawnOptions:{gitInit:true,enforceCredentialGate:true}})
const text=(value:unknown):string=>typeof value==='string'?value:Array.isArray(value)?value.map(x=>typeof x?.text==='string'?x.text:'').join(''):''
const lastUser=(request:unknown)=>{const body=(request as {body?:{messages?:{role:string;content:unknown}[]}}).body;return text(body?.messages?.findLast(m=>m.role==='user')?.content)}
for(const missing of ['default','selected']as const)test(`inherited provider credentials with real admission (missing=${missing})`,async({dawn},info)=>{
 const {page,app,workspace}=dawn
 const gate=await app.evaluate(()=>process.env.DAWN_SKIP_CREDENTIAL_GATE);expect(gate).toBe('0')
 const originalKey=await page.evaluate(()=>window.dawn!.invoke('setCredential',{providerId:'deepseek',secret:'fixture-deepseek-key'}));expect(originalKey.ok).toBe(true)
 const selectedKey=await page.evaluate(()=>window.dawn!.invoke('setCredential',{providerId:'groq',secret:'fixture-groq-key'}));expect(selectedKey.ok).toBe(true)
 const created=await page.evaluate(workspace=>window.dawn!.invoke('createTask',{agentId:'ds-chat',workspace}),workspace);expect(created.ok).toBe(true)
 await page.reload()
 const projectRow=page.locator('.proj-list .proj-item').first();await expect(projectRow.locator('.row').first()).toBeVisible()
 if(await projectRow.locator('.proj-session-list').count()===0)await projectRow.locator('.row').first().click()
 await projectRow.locator('.proj-session-list .sess-item .row').first().click()
 await expect(page.locator('main.main .model-trigger')).toContainText('deepseek-flash')
 const owner=await page.getByRole('tablist',{name:'同一处的会话'}).getByRole('tab',{selected:true}).getAttribute('data-session');expect(owner).toBeTruthy()
 expect(owner).toBe((created.data as {sessionId:string}).sessionId)
 const input=join(workspace,'fork-input.txt');writeFileSync(input,'preserve fork input\n')
 async function send(marker:string){
  await page.locator('main.main').getByRole('textbox').fill(marker);await page.getByRole('button',{name:'发送',exact:true}).click()
  await expect.poll(()=>dawn.requests.some(r=>lastUser(r)===marker)).toBe(true)
  await expect.poll(async()=>{
   const state=await page.evaluate(sessionId=>window.dawn!.invoke('subscribeSession',{sessionId}),owner!)
   const items=(state.data as {items:TranscriptItem[]}).items,index=items.findIndex(i=>i.type==='turn'&&i.who==='user'&&i.text===marker)
   return index>=0&&items.slice(index+1).some(i=>i.type==='turn'&&i.who==='agent'&&i.final)
  }).toBe(true)
  await expect(page.locator('main.main').getByRole('button',{name:'停止',exact:true})).toHaveCount(0)
 }
 await send('FORK_SOURCE_CONTEXT_MARKER')
 await page.locator('main.main .model-trigger').click();await page.getByRole('menuitem',{name:/groq-mock/}).click()
 await expect(page.locator('main.main .model-trigger')).toContainText('groq-mock')
 await send('FORK_SOURCE_SELECTED_MARKER')
 const sourceDir=join(workspace,'.dawn/sessions',owner!,'pi/sessions')
 const hashes=()=>Object.fromEntries(readdirSync(sourceDir).filter(n=>n.endsWith('.jsonl')).map(n=>[n,createHash('sha256').update(readFileSync(join(sourceDir,n))).digest('hex')]))
 const before=hashes()
 const projects=await page.evaluate(()=>window.dawn!.invoke('listProjects',{}));expect(projects.ok).toBe(true)
 const project=(projects.data as {projectId:string;workspace:string}[]).find(p=>p.workspace===workspace)!
 const sourceList=await page.evaluate(projectId=>window.dawn!.invoke('listSessions',{projectId}),project.projectId);expect(sourceList.ok).toBe(true)
 const agentId=(sourceList.data as {sessionId:string;agentId:string}[]).find(s=>s.sessionId===owner)!.agentId
 expect(agentId).toBe('ds-chat')
 const sessionRoot=join(workspace,'.dawn/sessions')
 const directoriesBefore=readdirSync(sessionRoot).sort()
 const sessionIdsBefore=(sourceList.data as {sessionId:string}[]).map(s=>s.sessionId).sort()
 const tasksBefore=await page.evaluate(()=>window.dawn!.invoke('listTasks',{}));expect(tasksBefore.ok).toBe(true)
 const taskIdsBefore=(tasksBefore.data as {taskId:string}[]).map(t=>t.taskId).sort()
 const removed=await page.evaluate(providerId=>window.dawn!.invoke('deleteCredential',{providerId}),missing==='default'?'deepseek':'groq');expect(removed.ok).toBe(true)
 const response=await page.evaluate(({workspace,owner,agentId})=>window.dawn!.invoke('createTask',{agentId,workspace,contextFromSessionId:owner}),{workspace,owner:owner!,agentId})
 const listed=await page.evaluate(projectId=>window.dawn!.invoke('listSessions',{projectId}),project.projectId);expect(listed.ok).toBe(true)
 const children=(listed.data as {sessionId:string;state:string}[]).filter(s=>s.sessionId!==owner)
 const receipt:{[key:string]:unknown}={missing,gate,sourceOwner:owner,agentId,sourceHashesBefore:before,response,children,directoriesBefore,sessionIdsBefore,taskIdsBefore,filesPreserved:readFileSync(input,'utf8')==='preserve fork input\n'}
 const save=()=>writeFileSync(info.outputPath('inherited-route.json'),JSON.stringify({...receipt,sourceHashesAfter:hashes()},null,2))
 save();await page.screenshot({path:info.outputPath('source-route.png')})
 if(missing==='selected'){
  expect(response.ok).toBe(false)
  expect(response).toMatchObject({error:{code:'invalid_request',message:expect.stringContaining('groq')}})
  expect(children).toHaveLength(0)
  expect(readdirSync(sessionRoot).sort()).toEqual(directoriesBefore)
  expect((listed.data as {sessionId:string}[]).map(s=>s.sessionId).sort()).toEqual(sessionIdsBefore)
  const tasks=await page.evaluate(()=>window.dawn!.invoke('listTasks',{}));expect(tasks.ok).toBe(true)
  expect((tasks.data as {taskId:string}[]).map(t=>t.taskId).sort()).toEqual(taskIdsBefore)
  receipt.noNewPersistentSessionTaskOrDirectory=true
 }else{
  expect(response.ok).toBe(true)
  const child=(response.data as {sessionId:string}).sessionId;expect(child).not.toBe(owner)
  const snapshot=await page.evaluate(sessionId=>window.dawn!.invoke('subscribeSession',{sessionId}),child);expect(snapshot.ok).toBe(true)
  expect((snapshot.data as {items:TranscriptItem[]}).items.some(i=>i.type==='turn'&&i.who==='user'&&i.text.includes('FORK_SOURCE_CONTEXT_MARKER'))).toBe(true)
  const lease=await page.evaluate(sessionId=>window.dawn!.invoke('acquireLease',{sessionId,holder:'user'}),child);expect(lease.ok).toBe(true)
  const marker='FORK_CHILD_ROUTE_MARKER'
  const childRequestStart=dawn.requests.length
  const oldIds=new Set((snapshot.data as {items:TranscriptItem[]}).items.map(i=>i.id))
  const sent=await page.evaluate(({sessionId,marker})=>window.dawn!.invoke('writeToSession',{sessionId,data:marker,as:'user'}),{sessionId:child,marker});expect(sent.ok).toBe(true)
  await expect.poll(()=>dawn.requests.slice(childRequestStart).some(r=>lastUser(r)===marker)).toBe(true)
  const wire=(dawn.requests.slice(childRequestStart).findLast(r=>lastUser(r)===marker) as {body:{model:string;messages:{role:string;content:unknown}[]}}).body
  expect(wire.model).toBe('groq-mock');expect(wire.messages.some(m=>m.role==='user'&&text(m.content).includes('FORK_SOURCE_CONTEXT_MARKER'))).toBe(true)
  await expect.poll(async()=>{
   const state=await page.evaluate(sessionId=>window.dawn!.invoke('subscribeSession',{sessionId}),child)
   const items=(state.data as {items:TranscriptItem[]}).items,index=items.findIndex(i=>i.type==='turn'&&i.who==='user'&&i.text===marker)
   const reply=index<0?undefined:items.slice(index+1).find(i=>i.type==='turn'&&i.who==='agent'&&i.final&&i.text===CANNED_REPLY&&!oldIds.has(i.id))
   if(reply)receipt.childNewFinalReply=reply
   return !!reply
  }).toBe(true)
  receipt.child=child;receipt.requestModel=wire.model;receipt.inheritedSourceInWire=true;save()
 }
 expect(hashes()).toEqual(before);expect(readFileSync(input,'utf8')).toBe('preserve fork input\n');save()
 if(missing==='selected'){
  const originalPid=await dawn.app.evaluate(()=>process.pid)
  const reopened=await dawn.重开()
  const reopenedPid=await dawn.app.evaluate(()=>process.pid);expect(reopenedPid).not.toBe(originalPid)
  const sessions=await reopened.evaluate(projectId=>window.dawn!.invoke('listSessions',{projectId}),project.projectId);expect(sessions.ok).toBe(true)
  const tasks=await reopened.evaluate(()=>window.dawn!.invoke('listTasks',{}));expect(tasks.ok).toBe(true)
  const sessionIds=(sessions.data as {sessionId:string}[]).map(s=>s.sessionId).sort()
  const taskIds=(tasks.data as {taskId:string}[]).map(t=>t.taskId).sort()
  expect(sessionIds).toEqual(sessionIdsBefore);expect(taskIds).toEqual(taskIdsBefore)
  expect(readdirSync(sessionRoot).sort()).toEqual(directoriesBefore)
  expect(hashes()).toEqual(before);expect(readFileSync(input,'utf8')).toBe('preserve fork input\n')
  receipt.reopenPersistence={originalPid,reopenedPid,sessionIds,taskIds,directories:readdirSync(sessionRoot).sort(),sourcePiBytesAndInputPreserved:true}
  save()
 }
})
