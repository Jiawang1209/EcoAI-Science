import {mkdirSync,writeFileSync,readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {展开过程,test,expect,在项目里开会话,进坞} from './fixtures.js'
import {collectTree} from '../src/runtime/process-tree.js'

test.describe('persistent parent budget',()=>{
 test.use({dawnOptions:{gitInit:true,toolCall:{when:'演示预算准入',toolName:'subagent',args:{agent:'scout',task:'只读确认，用一句话回答。'},once:false}}})
 test('admits two actual Pi children, refuses the third, and preserves accounting after restart',async({dawn},info)=>{
  let page=dawn.page;const {workspace}=dawn
  mkdirSync(join(workspace,'.dawn/agents'),{recursive:true})
  writeFileSync(join(workspace,'.dawn/agents/scout.md'),'---\nname: scout\ndescription: 只读预算测试\ntools: read,ls\n---\n只读确认，一句话回复。')
  await 在项目里开会话(page);await 进坞(page,'团队')
  let overview=page.getByRole('region',{name:'运行总览',exact:true})
  await overview.getByText('查看额度',{exact:true}).click()
  await overview.getByText('调整预算限制',{exact:true}).click()
  await overview.getByLabel('累计执行轮次上限',{exact:true}).fill('2')
  await overview.getByRole('button',{name:'委派限额生效',exact:true}).click()
  await expect(overview).toContainText('当前限制：轮次 2')
  const race=await page.evaluate(async()=>{
   const api=(window as unknown as {dawn:{invoke:(operation:string,request:unknown)=>Promise<any>}}).dawn
   const projects=await api.invoke('listProjects',{}),sessions=await api.invoke('listSessions',{projectId:projects.data[0].projectId,pageSize:200}),sessionId=sessions.data[0].sessionId
   const current=await api.invoke('getRunOverview',{sessionId}),before=current.data.budget
   const replies=await Promise.all([1,2].map(()=>api.invoke('setRunBudget',{sessionId,expectedRevision:before.revision,limits:{maxRuns:2}})))
   const after=(await api.invoke('getRunOverview',{sessionId})).data.budget
   return{before,after,replies}
  })
  expect(race.replies.filter((reply:{ok:boolean})=>reply.ok)).toHaveLength(1)
  expect(race.replies.find((reply:{ok:boolean})=>!reply.ok)).toMatchObject({error:{code:'invalid_request',message:expect.stringContaining('版本')}})
  expect(race.after.consumedRuns).toBe(race.before.consumedRuns)
  writeFileSync(info.outputPath('revision-race.json'),JSON.stringify(race,null,2))
  const send=async()=>{
   const owner=page.locator('main.main'),processIndex=await owner.locator('.response-process').count()
   const tools=page.locator('main.main .tool').filter({hasText:'subagent'}),before=await tools.count()
   await page.locator('main.main .composer textarea').fill('演示预算准入：只读确认')
   await page.getByRole('button',{name:'发送',exact:true}).click()
   await expect(owner.locator('.response-process').nth(processIndex)).toHaveAttribute('data-complete','true')
   await 展开过程(owner,processIndex)
   await expect(tools).toHaveCount(before+1);await expect(tools.last()).toHaveAttribute('data-status',/^(ok|error)$/)
   await expect(page.locator('main.main').getByRole('button',{name:'停止',exact:true})).toHaveCount(0)
  }
  await send();await expect(overview).toContainText('已准入 1 轮')
  await send();await expect(overview).toContainText('已准入 2 轮')
  await send();await expect(page.locator('main.main .tool').filter({hasText:'subagent'}).last()).toHaveAttribute('data-status','error')
  await expect(overview).toContainText('已准入 2 轮')
  const session=join(workspace,'.dawn/sessions',readdirSync(join(workspace,'.dawn/sessions'))[0]!),file=join(session,'orchestration/state.json')
  const before=JSON.parse(readFileSync(file,'utf8'))
  expect(before.budget.consumedRuns).toBe(2);expect(before.budget.active).toEqual([])
  expect(before.children.filter((c:{epoch:number})=>c.epoch===1)).toHaveLength(2)
  await page.screenshot({path:info.outputPath('budget-count.png')})
  page=await dawn.重开();await page.getByRole('button',{name:/^演示预算准入/}).click();await 进坞(page,'团队')
  overview=page.getByRole('region',{name:'运行总览',exact:true});await overview.getByText('查看额度',{exact:true}).click();await expect(overview).toContainText('已准入 2 轮')
  const after=JSON.parse(readFileSync(file,'utf8'));expect(after.budget).toEqual(before.budget)
  await overview.getByText('会话完整执行记录',{exact:true}).click()
  await overview.getByText('关键执行历史',{exact:true}).click();await expect(overview.locator('.run-history')).toContainText('预算阻止继续执行')
  await page.screenshot({path:info.outputPath('budget-recovery.png')})
  writeFileSync(info.outputPath('budget-evidence.json'),JSON.stringify({before:before.budget,after:after.budget,actualPiChildren:2,thirdRejected:true},null,2))
 })
 test('keeps missing SDK cache coverage unknown and blocks the next child under a token limit',async({dawn},info)=>{
  const {page,workspace}=dawn
  mkdirSync(join(workspace,'.dawn/agents'),{recursive:true});writeFileSync(join(workspace,'.dawn/agents/scout.md'),'---\nname: scout\ndescription: 用量测试\ntools: read,ls\n---\n只读回复。')
  await 在项目里开会话(page);await 进坞(page,'团队')
  const overview=page.getByRole('region',{name:'运行总览',exact:true})
  await overview.getByText('查看额度',{exact:true}).click()
  await overview.getByText('调整预算限制',{exact:true}).click();await overview.getByLabel('可核验 token 上限',{exact:true}).fill('1000000')
  await overview.getByRole('button',{name:'委派限额生效',exact:true}).click();await expect(overview).toContainText('token 1000000')
  const send=async()=>{
   const owner=page.locator('main.main'),processIndex=await owner.locator('.response-process').count()
   const tools=page.locator('main.main .tool').filter({hasText:'subagent'}),count=await tools.count()
   await page.locator('main.main .composer textarea').fill('演示预算准入：缺失缓存回执')
   await page.getByRole('button',{name:'发送',exact:true}).click()
   await expect(owner.locator('.response-process').nth(processIndex)).toHaveAttribute('data-complete','true')
   await 展开过程(owner,processIndex)
   await expect(tools).toHaveCount(count+1);await expect(tools.last()).toHaveAttribute('data-status',/^(ok|error)$/)
   await expect(page.locator('main.main').getByRole('button',{name:'停止',exact:true})).toHaveCount(0)
  }
  await send();await expect(overview).toContainText('未知用量 1 轮');await expect(overview).toContainText('无法按 token 限额继续')
  await send();await expect(page.locator('main.main .tool').filter({hasText:'subagent'}).last()).toHaveAttribute('data-status','error')
  await expect(overview).toContainText('已准入 1 轮')
  await page.screenshot({path:info.outputPath('unknown-usage-blocked.png')})
 })
})
test.describe('elapsed budget',()=>{
 test.use({dawnOptions:{gitInit:true,toolCall:{when:'演示历时预算',toolName:'subagent',args:{agent:'scout',task:'子任务慢：运行慢工具。'},once:true}}})
 test('cancels the real process tree and keeps the slot until it is gone',async({dawn},info)=>{
  const {page,workspace}=dawn
  mkdirSync(join(workspace,'.dawn/agents'),{recursive:true});writeFileSync(join(workspace,'.dawn/agents/scout.md'),'---\nname: scout\ndescription: 历时测试\ntools: read,bash\n---\n执行指定工具。')
  await 在项目里开会话(page);await 进坞(page,'团队')
  const overview=page.getByRole('region',{name:'运行总览',exact:true})
  await overview.getByText('查看额度',{exact:true}).click()
  await overview.getByText('调整预算限制',{exact:true}).click();await overview.getByLabel('总历时上限（分钟）',{exact:true}).fill('0.1')
  await overview.getByRole('button',{name:'委派限额生效',exact:true}).click();await expect(overview).toContainText('总历时 0.1 分钟')
  const baseline=new Set(collectTree(dawn.app.process().pid!).pids)
  await page.locator('main.main .composer textarea').fill('演示历时预算');await page.getByRole('button',{name:'发送',exact:true}).click()
  await expect(page.locator('.chip-group .chip').first().locator('.chip-activity')).toContainText('sleep 15')
  const owned=collectTree(dawn.app.process().pid!).pids.filter(pid=>!baseline.has(pid));expect(owned.length).toBeGreaterThan(0)
  await expect(overview).toContainText('总历时已到');await expect(overview).toContainText('已取消并排空')
  await expect.poll(()=>owned.filter(pid=>{try{process.kill(pid,0);return true}catch{return false}})).toEqual([])
  await page.screenshot({path:info.outputPath('elapsed-drained.png')})
  writeFileSync(info.outputPath('elapsed-evidence.json'),JSON.stringify({owned,allExited:true},null,2))
 })
})
