import {writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {test,expect,在项目里开会话,进坞} from './fixtures.js'
type Audit={teams:number;lists:{paths:string[];accepted:number;scopes:{path:string;scope:string}[]}[];restore:()=>void}
const hash=(file:string)=>createHash('sha256').update(readFileSync(file)).digest('hex')
test.use({dawnOptions:{gitInit:true}})
test('actual Team notifications refresh accepted child artifacts and preserve them across real restart',async({dawn},info)=>{
 let page=dawn.page,installed=false
 const {workspace,app}=dawn
 const input=join(workspace,'input.csv');writeFileSync(input,'x\n1\n2\n3\n');const inputHash=hash(input)
 await 在项目里开会话(page);await 进坞(page,'团队')
 const auto=page.getByRole('region',{name:'自动安排',exact:true})
 await auto.getByRole('textbox',{name:'任务目标',exact:true}).fill('清洗、建模并独立审阅 input.csv')
 await auto.getByRole('button',{name:'生成安排',exact:true}).click()
 await expect(auto.getByRole('status',{name:'任务块数',exact:true})).toHaveText('3 个任务块')
 await 进坞(page,'分析结果')
 const owner=(await page.getByRole('tablist',{name:'同一处的会话'}).getByRole('tab',{selected:true}).getAttribute('data-session'))!
 const dock=()=>page.locator('aside.right-dock'),row=()=>dock().getByRole('button',{name:'model.csv',exact:true})
 const stateFile=join(workspace,'.dawn/sessions',owner,'orchestration/state.json')
 const state=()=>JSON.parse(readFileSync(stateFile,'utf8')) as {children:{id:string;kind:string;epoch:number;resultEpoch:number;result?:{receipt?:{state:string;versions?:{outputs:{path:string;sha256:string}[]}}}}[]}
 try{
  // Observe real pushes and responses only; do not delay, replace or drop any event or data.
  await app.evaluate(({ipcMain,BrowserWindow},owner)=>{
   const channel='dawn:workbench:invoke',handlers=(ipcMain as unknown as {_invokeHandlers:Map<string,(...args:unknown[])=>Promise<unknown>>})._invokeHandlers,original=handlers.get(channel)
   if(!original)throw Error('Missing actual IPC handler')
   const contents=BrowserWindow.getAllWindows()[0]!.webContents,send=contents.send.bind(contents)
   const audit:Audit={teams:0,lists:[],restore:()=>{contents.send=send;ipcMain.removeHandler(channel);ipcMain.handle(channel,original);delete (globalThis as typeof globalThis&{teamArtifactAudit?:Audit}).teamArtifactAudit}}
   contents.send=(channel,...args)=>{
    if(args.some(value=>value&&typeof value==='object'&&(value as {sessionId?:string;type?:string}).sessionId===owner&&(value as {type?:string}).type==='team'))audit.teams++
    send(channel,...args)
   }
   ipcMain.removeHandler(channel);ipcMain.handle(channel,async(...args:unknown[])=>{
    const response=await original(...args) as {ok:boolean;data?:{taskArtifacts?:{path:string;scope:string}[];artifacts?:{path:string}[]}}
    if(args[1]==='listArtifacts'&&(args[2] as {sessionId?:string})?.sessionId===owner&&response.ok)audit.lists.push({paths:[...(response.data?.artifacts??[]),...(response.data?.taskArtifacts??[])].map(a=>a.path),accepted:response.data?.taskArtifacts?.length??0,scopes:(response.data?.taskArtifacts??[]).map(({path,scope})=>({path,scope}))})
    return response
   })
   ;(globalThis as typeof globalThis&{teamArtifactAudit?:Audit}).teamArtifactAudit=audit
  },owner);installed=true
  await page.locator('main.main .plan-card').getByRole('button',{name:'照这个做',exact:true}).click()
  await expect.poll(()=>{try{return state().children.filter(c=>c.kind==='team'&&c.result?.receipt?.state==='accepted').length}catch{return 0}},{timeout:45000}).toBe(3)
  await expect(page.locator('main.main').getByRole('button',{name:'停止',exact:true})).toHaveCount(0)
  const child=state().children.find(c=>c.result?.receipt?.versions?.outputs.some(o=>o.path==='model.csv'))!,output=join(workspace,'model.csv'),outputHash=hash(output)
  expect(child).toBeDefined();expect(child.resultEpoch).toBe(child.epoch);expect(child.result!.receipt!.versions!.outputs).toContainEqual(expect.objectContaining({path:'model.csv',sha256:outputHash}))
  const audit=()=>app.evaluate(()=>{const s=(globalThis as typeof globalThis&{teamArtifactAudit:Audit}).teamArtifactAudit;return{teams:s.teams,lists:s.lists}})
  const observed=await audit(),visible=await row().isVisible()
  const record:Record<string,unknown>={conditions:'actual Electron/Native/Pi Team child, frozen contract, host acceptance, unchanged actual event/IPC data, localhost inference',owner,childId:child.id,hostReceipt:child.result!.receipt,observed,visible,inputPreserved:hash(input)===inputHash,outputHash}
  const save=()=>writeFileSync(info.outputPath('team-artifacts.json'),JSON.stringify(record,null,2))
  save();await page.screenshot({path:info.outputPath('team-artifacts.png')})
  expect(observed.teams).toBeGreaterThan(1)
  await expect(row()).toBeVisible();expect(hash(input)).toBe(inputHash);expect(readFileSync(output,'utf8')).toBe('value\n2\n')
  await row().click();const versions=dock().getByRole('region',{name:'任务验收版本',exact:true});await expect(versions).toBeVisible()
  Object.assign(record,{versionText:await versions.innerText()});save()
  // Every task has host acceptance; the visible artifact must advance beyond the earlier stage snapshot.
  await expect(versions.getByText('最终成果',{exact:true})).toBeVisible({timeout:5000})
  // Counts are diagnostics: other real notifications may already expose these files.
  const final=await audit();expect(final.lists.some(r=>r.accepted>0&&r.paths.includes('model.csv'))).toBe(true)
  Object.assign(record,{observed:final,visible:true,versionPreview:true});save()
  await app.evaluate(()=>(globalThis as typeof globalThis&{teamArtifactAudit?:Audit}).teamArtifactAudit?.restore());installed=false
  const requests=dawn.requests.length,receipt=JSON.stringify(child.result!.receipt)
  page=await dawn.重开()
  const restored=page.getByRole('button',{name:/^清洗、建模并独立审阅 input\.csv/})
  await expect(restored).toBeVisible()
  await restored.click()
  await expect(page.getByRole('tablist',{name:'同一处的会话'}).getByRole('tab',{selected:true})).toHaveAttribute('data-session',owner)
  await 进坞(page,'分析结果')
  await expect(row()).toBeVisible()
  const after=state().children.find(c=>c.id===child.id)!
  expect(after.result!.receipt).toEqual(JSON.parse(receipt));expect(hash(output)).toBe(outputHash);expect(hash(input)).toBe(inputHash);expect(dawn.requests.length-requests).toBe(0)
  Object.assign(record,{restart:{realProcessRestart:true,receiptPreserved:true,inputPreserved:true,outputPreserved:true,newModelRequests:0}});save()
  await page.screenshot({path:info.outputPath('team-artifacts-restarted.png')})
  // A new Team is a real public action without any file/version change. Old accepted
  // task records must stop masquerading as the current Team's artifact sources.
  await row().click();await expect(dock().getByRole('region',{name:'任务验收版本',exact:true})).toBeVisible()
  const plan=await page.evaluate(sessionId=>window.dawn!.invoke('getSessionPlan',{sessionId}),owner);expect(plan.ok).toBe(true)
  const planId=(plan.data as {plan:{planId:string}}).plan.planId
  const ended=await page.evaluate(({owner,planId})=>window.dawn!.invoke('answerPlan',{sessionId:owner,planId,action:'finish'}),{owner,planId});expect(ended.ok).toBe(true)
  const created=await page.evaluate(()=>window.dawn!.invoke('createBot',{name:'New artifact context',role:'reply only',instructions:'REPLACEMENT_TEAM_NO_FILES: reply briefly without tools or file changes.'}));expect(created.ok).toBe(true)
  const botId=(created.data as {bot:{id:string}}).bot.id
  const dispatched=await page.evaluate(({owner,botId})=>window.dawn!.invoke('dispatchBotTask',{ownerSessionId:owner,botId,requestId:'new-artifact-context',instruction:'REPLACEMENT_TEAM_NO_FILES: reply only; do not modify any file.'}),{owner,botId});expect(dispatched.ok).toBe(true)
  const replacementId=(dispatched.data as {teamId:string}).teamId
  await expect.poll(async()=>{const result=await page.evaluate(sessionId=>window.dawn!.invoke('getRunOverview',{sessionId}),owner);return(result.data as {team?:{id:string}})?.team?.id}).toBe(replacementId)
  const authoritative=await page.evaluate(sessionId=>window.dawn!.invoke('listArtifacts',{sessionId}),owner);expect(authoritative.ok).toBe(true)
  expect((authoritative.data as {taskArtifacts?:unknown[]}).taskArtifacts??[]).toEqual([])
  Object.assign(record,{replacement:{teamId:replacementId,authoritativeArtifacts:authoritative.data,visibleVersionRegions:await dock().getByRole('region',{name:'任务验收版本',exact:true}).count(),inputPreserved:hash(input)===inputHash,outputPreserved:hash(output)===outputHash}});save()
  await page.screenshot({path:info.outputPath('team-artifacts-replacement.png')})
  await expect(dock().getByRole('region',{name:'任务验收版本',exact:true})).toHaveCount(0,{timeout:5000})
  expect(hash(output)).toBe(outputHash);expect(hash(input)).toBe(inputHash);expect(state().children.find(c=>c.id===child.id)!.result!.receipt).toEqual(JSON.parse(receipt))
  Object.assign(record,{replacement:{...(record.replacement as object),visibleVersionRegions:0,oldReceiptPreserved:true}});save()
 }finally{if(installed)await app.evaluate(()=>(globalThis as typeof globalThis&{teamArtifactAudit?:Audit}).teamArtifactAudit?.restore())}
})
