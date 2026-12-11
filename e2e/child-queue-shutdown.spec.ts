import {mkdirSync,writeFileSync,readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {展开过程,test,expect,在项目里开会话,进坞} from './fixtures.js'
import {collectTree} from '../src/runtime/process-tree.js'
const alive=(pid:number)=>{try{process.kill(pid,0);return true}catch{return false}}
test.use({dawnOptions:{gitInit:true,toolCall:[{when:'退出子任务排队',toolName:'start_subagent',args:{agent:'scout',task:'子任务慢：运行慢工具。'},once:false},{when:'子任务慢：运行慢工具。',toolName:'bash',args:{command:'sleep 15 & sleep 15 & sleep 15 & wait'},once:false}]}})
test('quitting with a shell tree, three lock waiters and a queued fifth drains processes without dispatch',async({dawn},info)=>{
 const {page,workspace}=dawn,pid=dawn.app.process().pid!,baseline=new Set(collectTree(pid).pids)
 mkdirSync(join(workspace,'.dawn/agents'),{recursive:true});writeFileSync(join(workspace,'.dawn/agents/scout.md'),'---\nname: scout\ndescription: 退出测试\ntools: read,bash\n---\n按要求运行工具。')
 const owned:number[]=[]
 try{
  await 在项目里开会话(page)
  for(let index=0;index<5;index++){
   await page.locator('main.main .composer textarea').fill(`退出子任务排队 ${index}`);await page.getByRole('button',{name:'发送',exact:true}).click()
   await 展开过程(page.locator('main.main'),index)
   await expect(page.locator('main.main .tool[data-tool-name="start_subagent"]')).toHaveCount(index+1)
   await expect(page.locator('main.main .tool[data-tool-name="start_subagent"]').last()).toHaveAttribute('data-status','ok')
   await expect(page.locator('main.main').getByRole('button',{name:'停止',exact:true})).toHaveCount(0)
  }
  await 进坞(page,'团队')
  const overview=page.getByRole('region',{name:'运行总览',exact:true})
  const rows=overview.locator('.run-overview-row[data-run]')
  await expect(rows.filter({has:page.locator('.collaboration-state[data-phase="queued"]')})).toHaveCount(1)
  const running=rows.filter({has:page.locator('.collaboration-state[data-phase="running"]')})
  await expect(running).toHaveCount(4)
  await expect(running.getByText('等待产物锁',{exact:true})).toHaveCount(3)
  await expect(running.getByText('后端执行',{exact:true})).toHaveCount(1)
  await expect.poll(()=>collectTree(pid).pids.filter(id=>!baseline.has(id)).length).toBeGreaterThanOrEqual(4)
  owned.push(...collectTree(pid).pids.filter(id=>!baseline.has(id)))
  expect(owned.length).toBeGreaterThanOrEqual(4)
  const session=join(workspace,'.dawn/sessions',readdirSync(join(workspace,'.dawn/sessions'))[0]!),file=join(session,'orchestration/state.json')
  const before=JSON.parse(readFileSync(file,'utf8'));expect(before.budget.consumedRuns).toBe(4)
  await page.screenshot({path:info.outputPath('children-and-queue.png')})
  await dawn.重开()
  const processState=spawnSync('ps',['-p',owned.join(','),'-o','pid=,ppid=,pgid=,stat=,comm='],{encoding:'utf8'}).stdout
  writeFileSync(info.outputPath('after-exit-processes.txt'),processState??'')
  await expect.poll(()=>owned.filter(alive),{timeout:1000}).toEqual([])
  const after=JSON.parse(readFileSync(file,'utf8'))
  expect(after.budget.consumedRuns).toBe(4);expect(after.budget.active).toEqual([])
  expect(after.children.filter((c:{epoch:number;state:string})=>c.epoch===0&&c.state==='cancelled')).toHaveLength(1)
  const facts=readFileSync(info.outputPath('electron-exit',`app-${pid}.jsonl`),'utf8').trim().split('\n').map(line=>JSON.parse(line).event)
  expect(facts).toContain('shutdown-drained')
  writeFileSync(info.outputPath('queued-exit-evidence.json'),JSON.stringify({before:before.budget,after:after.budget,owned,allExited:true,events:facts},null,2))
 }finally{for(const id of owned)if(alive(id))try{process.kill(id,'SIGKILL')}catch{}}
})

test.describe('four read-only Pi processes',()=>{
 test.use({dawnOptions:{gitInit:true,toolCall:{when:'退出只读子任务排队',toolName:'start_subagent',args:{agent:'reader',task:'ECOAI_READONLY_HOLD',contract:{access:'read-only'}},once:false}}})
 test('drains four real isolated Pi requests while leaving the fifth unspawned',async({dawn},info)=>{
  const {page,workspace}=dawn,pid=dawn.app.process().pid!,baseline=new Set(collectTree(pid).pids),owned:number[]=[]
  mkdirSync(join(workspace,'.dawn/agents'),{recursive:true});writeFileSync(join(workspace,'.dawn/agents/reader.md'),'---\nname: reader\ndescription: read-only admission fixture\ntools: read\n---\nRead the declared workspace fixture only.')
  writeFileSync(join(workspace,'hold.txt'),'isolated request fixture')
  try{
   await 在项目里开会话(page)
   for(let index=0;index<5;index++){
    await page.locator('main.main .composer textarea').fill(`退出只读子任务排队 ${index}`);await page.getByRole('button',{name:'发送',exact:true}).click()
    await 展开过程(page.locator('main.main'),index)
    await expect(page.locator('main.main .tool[data-tool-name="start_subagent"]')).toHaveCount(index+1)
    await expect(page.locator('main.main .tool[data-tool-name="start_subagent"]').last()).toHaveAttribute('data-status','ok')
    await expect(page.locator('main.main').getByRole('button',{name:'停止',exact:true})).toHaveCount(0)
   }
   await 进坞(page,'团队');const overview=page.getByRole('region',{name:'运行总览',exact:true})
   const rows=overview.locator('.run-overview-row[data-run]')
   await expect(rows.filter({has:page.locator('.collaboration-state[data-phase="queued"]')})).toHaveCount(1);await expect(rows.filter({has:page.locator('.collaboration-state[data-phase="running"]')})).toHaveCount(4)
   await expect.poll(()=>collectTree(pid).pids.filter(id=>!baseline.has(id)).length).toBeGreaterThanOrEqual(4)
   const actualPiPids=()=>{
    const candidates=collectTree(pid).pids.filter(id=>!baseline.has(id));if(!candidates.length)return[]
    return spawnSync('ps',['-p',candidates.join(','),'-o','pid=,command='],{encoding:'utf8'}).stdout.split('\n').filter(line=>line.includes('subagent-child.js')).map(line=>Number(line.trim().split(/\s+/)[0]))
   }
   await expect.poll(()=>actualPiPids().length).toBe(4)
   const piPids=actualPiPids();expect(new Set(piPids).size).toBe(4)
   owned.push(...collectTree(pid).pids.filter(id=>!baseline.has(id)));expect(owned.length).toBeGreaterThanOrEqual(4)
   const session=join(workspace,'.dawn/sessions',readdirSync(join(workspace,'.dawn/sessions'))[0]!),file=join(session,'orchestration/state.json'),before=JSON.parse(readFileSync(file,'utf8'))
   expect(before.budget.consumedRuns).toBe(4);expect(before.children.filter((c:{activity?:{stage:string}})=>c.activity?.stage==='lock-wait')).toHaveLength(0)
   await page.screenshot({path:info.outputPath('four-read-only-pi.png')});await dawn.重开()
   await expect.poll(()=>owned.filter(alive),{timeout:1000}).toEqual([])
   const after=JSON.parse(readFileSync(file,'utf8'));expect(after.budget.consumedRuns).toBe(4);expect(after.budget.active).toEqual([])
   expect(after.children.filter((c:{epoch:number;state:string})=>c.epoch===0&&c.state==='cancelled')).toHaveLength(1)
   writeFileSync(info.outputPath('four-pi-evidence.json'),JSON.stringify({owned,before:before.budget,after:after.budget,allExited:true,actualReadOnlyPiProcesses:4,piPids},null,2))
  }finally{for(const id of owned)if(alive(id))try{process.kill(id,'SIGKILL')}catch{}}
 })
})
