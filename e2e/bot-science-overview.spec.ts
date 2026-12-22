import {mkdirSync,writeFileSync,readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {test,expect,在项目里开会话,进坞} from './fixtures.js'

test.use({dawnOptions:{scienceBatch:'incremental',scienceBatchBotExecutors:true}})
test('real Bot science overview shows blocked numeric proof then historical reuse and rerun',async({dawn},info)=>{
 const {page,workspace}=dawn,dir=info.outputPath('evidence');mkdirSync(dir,{recursive:true})
 const input='x\n1\n2\n3\n4\n5\n';for(const file of ['in.csv','other.csv'])writeFileSync(join(workspace,file),input)
 const readTeam=()=>{for(const id of readdirSync(join(workspace,'.dawn','sessions'))){try{const root=join(workspace,'.dawn','sessions',id),current=readFileSync(join(root,'teams/current'),'utf8').trim(),file=join(root,'teams',current,'team.json');return{team:JSON.parse(readFileSync(file,'utf8')),file}}catch{}}}
 await 在项目里开会话(page)
 const botIds=await page.evaluate(async()=>{
  const created=[]
  for(const [name,role]of [['核查助手','科研数据核查'],['分析助手','科研分析执行'],['审阅助手','科研独立审阅']]){const r=await window.dawn!.invoke('createBot',{name:name!,role:role!,instructions:'Use frozen contract and submit_task_result. Execute the real tools and retain scripts.'}) as {data:{bot:{id:string}}};created.push(r.data.bot.id)}
  return created.sort()
 })
 await 进坞(page,'Bot');await expect(page.locator('.bot-list li')).toHaveCount(3)
 const main=page.locator('main.main'),dock=page.locator('aside.right-dock'),box=main.locator('textarea.composer-field'),send=main.getByRole('button',{name:'发送',exact:true})
 await box.fill('科研批量验收：用专业 Bot 处理样地 A 和 B，结果须由宿主独立核验。');await send.click()
 await expect.poll(()=>readTeam()?.team.scienceBatch?.status,{timeout:45000}).toBe('blocked')
 await expect(send).toBeEnabled()
 const source=readTeam()!,sourceBytes=readFileSync(source.file,'utf8')
 expect(source.team.members.filter((m:any)=>m.botId).map((m:any)=>m.botId).sort()).toEqual(botIds)
 expect(source.team.scienceBatch.items[0].completed.status).toBe('completed')
 expect(source.team.tasks.some((t:any)=>t.receipt?.acceptance?.checks.some((c:any)=>c.id==='numeric.mean'&&String(c.expected)==='3'&&String(c.actual)==='999'))).toBe(true)
 const retained=source.team.scienceBatch.items[0].definition.outputs.map((p:string)=>({path:p,content:readFileSync(join(workspace,p),'utf8')}))
 await dock.getByRole('tab',{name:'团队对话',exact:true}).click()
 const overview=dock.getByRole('region',{name:'团队进展摘要',exact:true})
 const metrics=(team:any)=>{const tasks=team.tasks.filter((t:any)=>team.members.some((m:any)=>m.botId&&m.name===t.assignee));return `任务已返回 ${tasks.filter((t:any)=>t.status==='completed').length}/${tasks.length}`}
 await expect(overview).toContainText(metrics(source.team))
 const sourceCards={pipeline:await overview.locator('.science-pipeline-status').count(),acceptance:await overview.getByRole('region',{name:'宿主验收',exact:true}).count()}
 const sourceText=await overview.textContent()
 await dock.screenshot({path:join(dir,'source-blocked.png')})
 const before=dawn.requests.length
 await box.fill('局部重跑：B 的生成错误已修正，请派生新批次，复用满足全部条件的历史项，只重跑必要项。');await send.click()
 await expect.poll(()=>{const next=readTeam()?.team;return next?.id!==source.team.id?next?.scienceBatch?.status:undefined},{timeout:45000}).toBe('completed')
 await expect(send).toBeEnabled()
 const derived=readTeam()!.team
 expect(derived.scienceBatch.items.map((i:any)=>i.reuse.mode)).toEqual(['reused','rerun'])
 expect(derived.members.filter((m:any)=>m.botId).map((m:any)=>m.botId).sort()).toEqual(botIds)
 expect(readFileSync(source.file,'utf8')).toBe(sourceBytes)
 expect(derived.tasks.filter((t:any)=>!t.reusedFrom&&t.contract?.resultType==='model-metrics')).toHaveLength(1)
 expect(derived.tasks.filter((t:any)=>t.reusedFrom)).toHaveLength(3)
 for(const file of ['in.csv','other.csv'])expect(readFileSync(join(workspace,file),'utf8')).toBe(input)
 for(const file of retained)expect(readFileSync(join(workspace,file.path),'utf8')).toBe(file.content)
 const summary=readFileSync(join(workspace,derived.scienceBatch.summaryOutputs[0]),'utf8')
 expect(JSON.parse(summary).items.map((i:any)=>i.data.metrics.mean)).toEqual([3,3])
 writeFileSync(join(dir,'source-team.json'),sourceBytes);writeFileSync(join(dir,'derived-team.json'),JSON.stringify(derived,null,2));writeFileSync(join(dir,'derived-summary.json'),summary)
 await expect(overview).toContainText(metrics(derived))
 const derivedCards={pipeline:await overview.locator('.science-pipeline-status').count(),reuse:await overview.locator('.science-reuse-status').count(),acceptance:await overview.getByRole('region',{name:'宿主验收',exact:true}).count()}
 writeFileSync(join(dir,'bot-science-electron.json'),JSON.stringify({conditions:'isolated Electron/Pi/Python; localhost deterministic inference; synthetic inputs',botIds,sourceCards,derivedCards,sourcePreserved:true,inputsPreserved:true,initialRequests:before,incrementalRequests:dawn.requests.length-before,sourceTeamId:source.team.id,derivedTeamId:derived.id},null,2))
 await dock.screenshot({path:join(dir,'derived-overview.png')})
 expect(sourceCards).toEqual({pipeline:1,acceptance:1})
 expect(sourceText).toContain('期望 3，实际 999')
 expect(derivedCards).toEqual({pipeline:1,reuse:1,acceptance:1})
 await expect(overview.locator('.science-reuse-status')).toContainText('复用 1 项，重跑 1 项')
 await expect(overview.getByRole('region',{name:'宿主验收',exact:true})).toContainText('历史证明（本次未执行）')
 await expect(overview.locator('.science-pipeline-status')).toContainText('交付检查通过')
 await 进坞(page,'文件');await 进坞(page,'Bot');await expect(overview.locator('.science-reuse-status')).toBeVisible()
 await page.locator('.body').evaluate(el=>el.style.setProperty('--dawn-dock-w','280px'))
 await overview.scrollIntoViewIfNeeded()
 expect(await dock.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true)
 expect(await overview.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true)
 await dock.screenshot({path:join(dir,'derived-light-280.png')})
 await page.evaluate(()=>{document.documentElement.classList.remove('dawn-light');document.documentElement.classList.add('dawn-dark')})
 await dock.screenshot({path:join(dir,'derived-dark-280.png')})
 await overview.locator('.science-reuse-status').scrollIntoViewIfNeeded()
 await dock.screenshot({path:join(dir,'reuse-dark-280.png')})
 await overview.locator('.science-reuse-status').screenshot({path:join(dir,'reuse-decisions.png')})
 await overview.getByRole('region',{name:'宿主验收',exact:true}).scrollIntoViewIfNeeded()
 await dock.screenshot({path:join(dir,'acceptance-dark-280.png')})
})
