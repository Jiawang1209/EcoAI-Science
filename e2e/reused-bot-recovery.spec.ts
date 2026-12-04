import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import Database from 'better-sqlite3'
import {test,expect,在项目里开会话} from './fixtures.js'
import type {团队} from '../src/team/types.js'
import type {RunOverview} from '../src/protocol/run-overview.js'
import type {TranscriptItem} from '../src/protocol/index.js'

test.use({dawnOptions:{scienceBatch:'incremental',scienceBatchBotExecutors:true}})
test('restart restores current Bot receipts without delivering adopted historical tasks again',async({dawn},info)=>{
 let page=dawn.page
 const {workspace,dbPath}=dawn,dir=info.outputPath('evidence');mkdirSync(dir,{recursive:true})
 const input='x\n1\n2\n3\n4\n5\n'
 for(const file of ['in.csv','other.csv'])writeFileSync(join(workspace,file),input)
 await 在项目里开会话(page)
 const owner=await page.getByRole('tablist',{name:'同一处的会话'}).getByRole('tab',{selected:true}).getAttribute('data-session');expect(owner).toBeTruthy()
 const teamsRoot=join(workspace,'.dawn/sessions',owner!,'teams')
 const readCurrent=()=>{try{const id=readFileSync(join(teamsRoot,'current'),'utf8').trim(),file=join(teamsRoot,id,'team.json');return{team:JSON.parse(readFileSync(file,'utf8')) as 团队,file}}catch{return undefined}}
 const rows=()=>{const db=new Database(dbPath,{readonly:true});try{return db.prepare('SELECT * FROM bot_results ORDER BY result_id').all() as {result_id:string;team_id:string;task_id:string;delivered_at:string|null}[]}finally{db.close()}}
 const hash=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex')
 await page.evaluate(async()=>{
  for(const [name,role] of [['核查助手','科研数据核查'],['分析助手','科研分析执行'],['审阅助手','科研独立审阅']] as const){
   const result=await window.dawn!.invoke('createBot',{name,role,instructions:'Use frozen scientific contract and submit_task_result; execute real tools.'})
   if(!result.ok)throw new Error(JSON.stringify(result.error))
  }
 })
 const send=async(text:string)=>{await page.locator('main.main').getByRole('textbox').fill(text);await page.getByRole('button',{name:'发送',exact:true}).click()}
 await send('科研批量验收：用专业 Bot 处理样地 A 和 B，结果须由宿主独立核验。')
 await expect.poll(()=>readCurrent()?.team.scienceBatch?.status,{timeout:45000}).toBe('blocked')
 const source=readCurrent()!,sourceHash=hash(source.file)
 expect(source.team.scienceBatch!.items[0]!.completed?.status).toBe('completed')
 expect(source.team.tasks.some(t=>t.receipt?.acceptance?.checks.some(c=>c.id==='numeric.mean'&&String(c.expected)==='3'&&String(c.actual)==='999'))).toBe(true)
 await expect(page.getByRole('button',{name:'发送',exact:true})).toBeEnabled()
 await send('局部重跑：B 的生成错误已修正，请派生新批次，复用满足全部条件的历史项，只重跑必要项。')
 await expect.poll(()=>{const next=readCurrent()?.team;return next?.id!==source.team.id?next?.scienceBatch?.status:undefined},{timeout:45000}).toBe('completed')
 const derived=readCurrent()!.team,reused=derived.tasks.filter(t=>t.reusedFrom),current=derived.tasks.filter(t=>!t.reusedFrom&&derived.members.some(m=>m.botId&&m.name===t.assignee))
 expect(derived.scienceBatch!.items.map(i=>i.reuse?.mode)).toEqual(['reused','rerun'])
 expect(reused).toHaveLength(3);expect(current).toHaveLength(3)
 const settled=[...source.team.tasks.filter(t=>source.team.members.some(m=>m.botId&&m.name===t.assignee)).map(t=>({team:source.team.id,task:t})),...current.map(t=>({team:derived.id,task:t}))].filter(({task})=>['completed','failed','cancelled'].includes(task.status))
 await expect.poll(()=>settled.every(({team,task})=>rows().some(r=>r.team_id===team&&r.task_id===task.id&&r.delivered_at)),{timeout:15000}).toBe(true)
 const before=rows()
 expect(before.some(r=>r.team_id===derived.id&&reused.some(t=>t.id===r.task_id))).toBe(false)
 const retained=source.team.scienceBatch!.items[0]!.definition.outputs.map(path=>({path,sha256:hash(join(workspace,path))}))
 const sourceRows=before.filter(r=>r.team_id===source.team.id)
 const last=current.at(-1)!,probe=before.find(r=>r.team_id===derived.id&&r.task_id===last.id)!
 expect(reused.every(t=>derived.tasks.indexOf(t)<derived.tasks.indexOf(last))).toBe(true)
 const stopped=await page.evaluate(sessionId=>window.dawn!.invoke('stopSession',{sessionId}),owner!);expect(stopped.ok).toBe(true)
 // Only the disposable fixture outbox is changed. A positive ordinary recovery receipt
 // proves the restarted recovery loop traversed the adopted tasks before our checks.
 const db=new Database(dbPath)
 try{expect(db.prepare('DELETE FROM bot_results WHERE result_id=?').run(probe.result_id).changes).toBe(1)}finally{db.close()}
 const afterRemoval=rows();expect(afterRemoval).toHaveLength(before.length-1)
 const requestsBeforeRestart=dawn.requests.length
 page=await dawn.重开()
 const subscribed=await page.evaluate(sessionId=>window.dawn!.invoke('subscribeSession',{sessionId}),owner!);expect(subscribed.ok).toBe(true)
 await expect.poll(()=>rows().find(r=>r.result_id===probe.result_id)?.delivered_at,{timeout:15000}).toBeTruthy()
 await expect.poll(()=>rows().every(r=>r.delivered_at!==null),{timeout:15000}).toBe(true)
 const after=rows(),adoptedRows=after.filter(r=>r.team_id===derived.id&&reused.some(t=>t.id===r.task_id))
 const snapshot=await page.evaluate(sessionId=>window.dawn!.invoke('subscribeSession',{sessionId}),owner!);expect(snapshot.ok).toBe(true)
 const inheritedMarkers=(snapshot.data as {items:TranscriptItem[]}).items.filter(i=>i.type==='turn'&&i.who==='user'&&reused.some(t=>i.text.includes(`[bot-result:${derived.id}:${t.id}:`)))
 const receipt={conditions:'actual isolated Electron/Pi/Python; localhost inference; one private ordinary outbox row removed as recovery probe',owner,sourceTeam:source.team.id,derivedTeam:derived.id,reusedTaskIds:reused.map(t=>t.id),probeResultId:probe.result_id,before,afterRemoval,after,adoptedRows,inheritedMarkers,requestsAfterRestart:dawn.requests.length-requestsBeforeRestart,sourceHashBefore:sourceHash,sourceHashAfter:hash(source.file),retained:retained.map(f=>({...f,after:hash(join(workspace,f.path))})),inputsPreserved:['in.csv','other.csv'].every(f=>readFileSync(join(workspace,f),'utf8')===input)}
 writeFileSync(join(dir,'recovery.json'),JSON.stringify(receipt,null,2));writeFileSync(join(dir,'source-team.json'),JSON.stringify(source.team,null,2));writeFileSync(join(dir,'derived-team.json'),JSON.stringify(derived,null,2))
 await page.screenshot({path:join(dir,'after-restart.png')})
 expect(adoptedRows).toEqual([]);expect(inheritedMarkers).toEqual([])
 expect(after).toHaveLength(before.length)
 expect(after.filter(r=>r.team_id===source.team.id)).toEqual(sourceRows)
 expect(receipt.requestsAfterRestart).toBe(0)
 expect(receipt.sourceHashAfter).toBe(sourceHash);expect(receipt.inputsPreserved).toBe(true)
 for(const file of receipt.retained)expect(file.after).toBe(file.sha256)
 const restored=readCurrent()!.team
 expect(restored.tasks.filter(t=>t.reusedFrom)).toEqual(reused)
 const overview=await page.evaluate(sessionId=>window.dawn!.invoke('getRunOverview',{sessionId}),owner!);expect(overview.ok).toBe(true)
 expect((overview.data as RunOverview).team?.id).toBe(derived.id)
 expect((overview.data as RunOverview).team?.tasks.filter(t=>t.reusedFrom).map(t=>t.id)).toEqual(reused.map(t=>t.id))
})
