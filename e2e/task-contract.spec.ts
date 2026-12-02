import {mkdirSync,writeFileSync,readFileSync,readdirSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {test,expect,在项目里开会话,进坞} from './fixtures.js'
for(const mode of ['write','read-only','execution','missing-input','review'] as const)test.describe(mode,()=>{
 test.use({dawnOptions:{gitInit:true,toolCall:{when:'验收当前任务契约',toolName:'start_subagent',args:{agent:'writer',task:`ECOAI_TASK_CONTRACT_${mode}`,contract:{submission:'tool',access:mode==='execution'?'workspace-exec':mode==='read-only'||mode==='review'?'read-only':'workspace-write',inputs:mode==='missing-input'?['missing.csv']:mode==='review'?['in.csv']:[],outputs:mode==='read-only'||mode==='review'?[]:['results/contract.txt'],requireExecution:mode==='execution',...(mode==='review'?{resultType:'review',requireReview:true}:{})}}}}})
 test('checks actual child tools and files, visible receipts and pure restart history',async({dawn},info)=>{
  let page=dawn.page;const {workspace}=dawn
  mkdirSync(join(workspace,'.dawn/agents'),{recursive:true});writeFileSync(join(workspace,'.dawn/agents/writer.md'),'---\nname: writer\ndescription: isolated contract fixture\ntools: read, write, bash\n---\nUse the frozen contract and submit_task_result.\n')
  if(mode==='review')writeFileSync(join(workspace,'in.csv'),'x\n1\n2\n')
  await 在项目里开会话(page);await 进坞(page,'团队')
  await page.locator('main.main .composer textarea').fill('验收当前任务契约');await page.getByRole('button',{name:'发送',exact:true}).click()
  let overview=page.getByRole('region',{name:'运行总览',exact:true})
  const accepted=mode==='write'||mode==='execution'||mode==='review'
  await expect(overview).toContainText(accepted?'宿主验收通过':'宿主验收阻塞',{timeout:45000})
  await expect(page.locator('main.main').getByRole('button',{name:'停止',exact:true})).toHaveCount(0,{timeout:45000})
  const root=join(workspace,'.dawn/sessions'),states=readdirSync(root).flatMap(id=>{try{return[JSON.parse(readFileSync(join(root,id,'orchestration/state.json'),'utf8'))]}catch{return[]}})
  const state=states.find(s=>s.children?.some((c:{kind:string})=>c.kind==='subagent'))!,child=state.children.find((c:{kind:string})=>c.kind==='subagent')
  expect(child.result.receipt.state).toBe(accepted?'accepted':'blocked');expect(child.resultEpoch).toBe(child.epoch)
  if(accepted&&mode!=='review')expect(readFileSync(join(workspace,'results/contract.txt'),'utf8')).toBe(mode==='execution'?'executed\n':'contract output\n')
  else expect(existsSync(join(workspace,'results/contract.txt'))).toBe(false)
  if(mode==='write')expect(child.settings.scope.tools).not.toContain('bash')
  if(mode==='execution')expect(child.result.trace.records.some((r:{name:string;execution:string})=>r.name==='bash'&&r.execution==='ran')).toBe(true)
  if(mode==='read-only'){expect(child.settings.scope.tools).not.toContain('write');expect(child.result.trace.records.some((r:{name:string;status:string})=>r.name==='write'&&r.status==='done')).toBe(false)}
  if(mode==='review'){expect(child.result.receipt.result).toMatchObject({verification:{state:'reviewed'},data:{kind:'review',verdict:'pass',reviewedPaths:['in.csv']}});expect(child.result.trace.records).toContainEqual(expect.objectContaining({name:'read',status:'done',path:'in.csv'}));expect(readFileSync(join(workspace,'in.csv'),'utf8')).toBe('x\n1\n2\n')}
  if(mode==='missing-input')expect(child.result.trace).toBeUndefined()
  const before=JSON.stringify(child.result)
  await overview.locator('.collaboration-detail').scrollIntoViewIfNeeded()
  await expect(overview.locator('.collaboration-detail')).toContainText(accepted?'宿主验收通过':'宿主验收阻塞')
  await page.screenshot({path:info.outputPath(`contract-${mode}.png`)})
  page=await dawn.重开();await page.getByRole('button',{name:/^验收当前任务契约/}).click();await 进坞(page,'团队')
  overview=page.getByRole('region',{name:'运行总览',exact:true});await expect(overview).toContainText(accepted?'宿主验收通过':'宿主验收阻塞')
  const after=JSON.parse(readFileSync(join(root,state.ownerSessionId,'orchestration/state.json'),'utf8'))
  expect(JSON.stringify(after.children.find((c:{id:string})=>c.id===child.id).result)).toBe(before)
  writeFileSync(info.outputPath('contract-receipt.json'),JSON.stringify({mode,receipt:child.result.receipt,trace:child.result.trace,usage:child.result.observation,isolated:true},null,2))
 })
})
