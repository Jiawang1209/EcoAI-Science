/** Default shared fake model, real source discovery and real Pi child; no tool override. */
import {mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {test,expect,在项目里开会话,进坞} from './fixtures.js'

test('default evidence demo freezes the early message for a built-in agent without tool injection',async({dawn},info)=>{
 const {page,workspace,requests}=dawn
 const original=readFileSync(join(workspace,'README.md'),'utf8')
 await 在项目里开会话(page)
 const send=async(text:string)=>{
  await page.locator('main.main .composer textarea').fill(text)
  await page.getByRole('button',{name:'发送',exact:true}).click()
  await expect(page.locator('main.main').getByRole('button',{name:'停止',exact:true})).toHaveCount(0)
 }
 await send('早期约束：保留原始样本；方法为只读核对，单位 synthetic。')
 await expect(page.locator('main.main')).toContainText('假模型已应答')
 await send('演示证据交接')
 let record:any,dir='',owner=''
 await expect.poll(()=>{
  try{for(const id of readdirSync(join(workspace,'.dawn/sessions'))){
   const parent=join(workspace,'.dawn/sessions',id)
   const state=JSON.parse(readFileSync(join(parent,'orchestration/state.json'),'utf8'))
   const children=state.children.filter((child:any)=>child.kind==='subagent')
   if(children.length){expect(children).toHaveLength(1);record=children[0];owner=id;dir=join(parent,'subagents',...record.address);return record.state}
  }}catch{}return undefined
 }).toBe('completed')
 expect(record.label).toBe('data-auditor')
 const capsule=JSON.parse(readFileSync(join(dir,'handoff.json'),'utf8'))
 expect(capsule.version).toBe(2);expect(capsule.sourceSessionId).toBe(owner)
 expect(capsule.entries).toHaveLength(1)
 expect(capsule.entries[0].text).toBe('早期约束：保留原始样本；方法为只读核对，单位 synthetic。')
 expect(capsule.selection.messageIds).toEqual([capsule.entries[0].id])
 expect(capsule.references).toEqual([]);expect(record.handoffSha256).toBe(capsule.sha256)
 // Preserve the built-in agent's existing tools; handoff itself grants no capability.
 expect(record.settings.scope.tools).toEqual(['read','bash','glob','grep'])
 expect(record.settings.scope.inputs).toEqual([]);expect(record.settings.scope.outputs).toEqual([])
 const transcript=readdirSync(join(dir,'transcript')).filter(file=>file.endsWith('.jsonl')).map(file=>readFileSync(join(dir,'transcript',file),'utf8')).join('\n')
 expect(transcript).toContain(capsule.sha256);expect(transcript).toContain('单位 synthetic')
 expect(readFileSync(join(workspace,'README.md'),'utf8')).toBe(original)
 const bodies=requests.map((request:any)=>request.body)
 const calls=bodies.flatMap((body:any)=>body?.messages??[]).filter((message:any)=>message.role==='assistant').flatMap((message:any)=>message.tool_calls??[])
 expect(calls.some((call:any)=>call.function?.name==='subagent_context_sources')).toBe(true)
 expect(calls.some((call:any)=>call.function?.name==='subagent')).toBe(true)
 await 进坞(page,'团队')
 const overview=page.getByRole('region',{name:'运行总览',exact:true})
 await overview.getByRole('button',{name:'data-auditor',exact:true}).click()
 await overview.getByRole('tab',{name:'交接',exact:true}).click()
 await overview.locator('summary').filter({hasText:'已冻结交接'}).click()
 await expect(overview).toContainText('早期约束')
 const out=info.outputPath('evidence');mkdirSync(out,{recursive:true})
 await page.screenshot({path:join(out,'default-evidence-handoff.png')})
 writeFileSync(join(out,'actual.json'),JSON.stringify({actualElectron:true,localhostInference:true,toolCallOverride:false,scientificValidation:false,capsule,record,originalPreserved:true},null,2))
})
