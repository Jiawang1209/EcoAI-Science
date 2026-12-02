import {mkdirSync,writeFileSync,readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {test,expect,在项目里开会话,进坞} from './fixtures.js'
import {collectTree} from '../src/runtime/process-tree.js'
const alive=(pid:number)=>{try{process.kill(pid,0);return true}catch{return false}}
test.use({dawnOptions:{gitInit:true,toolCall:[{when:'退出子任务排队',toolName:'start_subagent',args:{agent:'scout',task:'子任务慢：运行慢工具。'},once:false},{when:'子任务慢：运行慢工具。',toolName:'bash',args:{command:'sleep 15'},once:false}]}})
test('quitting with four actual children and a queued fifth drains processes and never dispatches the queue',async({dawn},info)=>{
 const {page,workspace}=dawn,pid=dawn.app.process().pid!,baseline=new Set(collectTree(pid).pids)
 mkdirSync(join(workspace,'.dawn/agents'),{recursive:true});writeFileSync(join(workspace,'.dawn/agents/scout.md'),'---\nname: scout\ndescription: 退出测试\ntools: read,bash\n---\n按要求运行工具。')
 const owned:number[]=[]
 try{
  await 在项目里开会话(page)
  for(let index=0;index<5;index++){
   await page.locator('main.main .composer textarea').fill(`退出子任务排队 ${index}`);await page.getByRole('button',{name:'发送',exact:true}).click()
   await expect(page.locator('.tool[data-tool-name="start_subagent"]')).toHaveCount(index+1)
   await expect(page.locator('.tool[data-tool-name="start_subagent"]').last()).toHaveAttribute('data-status','ok')
   await expect(page.locator('main.main').getByRole('button',{name:'停止',exact:true})).toHaveCount(0)
  }
  await 进坞(page,'团队')
  const overview=page.getByRole('region',{name:'运行总览',exact:true})
  await expect(overview.locator('[data-phase="queued"]')).toHaveCount(1)
  await expect(overview.locator('[data-phase="running"]')).toHaveCount(4)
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
