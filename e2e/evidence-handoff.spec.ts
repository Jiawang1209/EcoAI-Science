/** Actual host source discovery, frozen v2 capsule and Pi subprocess; synthetic localhost workflow only. */
import {mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {test,expect,在项目里开会话,进坞} from './fixtures.js'
const receiver={when:'F11C use selected frozen evidence',toolName:'subagent',args:{} as Record<string,unknown>}
test.use({dawnOptions:{gitInit:true,sciencePipeline:'pass',toolCall:[{when:'F11C list evidence sources',toolName:'subagent_context_sources',args:{}},receiver]}})
test('freezes a selected parent body, real route and accepted historical versions without widening receiver tools',async({dawn},info)=>{
 const{page,workspace,requests}=dawn,out=info.outputPath('evidence');mkdirSync(out,{recursive:true})
 mkdirSync(join(workspace,'.dawn/agents'),{recursive:true});writeFileSync(join(workspace,'in.csv'),'x\n1\n2\n3\n4\n5\n')
 for(const stage of ['check','analyze','review'])writeFileSync(join(workspace,'.dawn/agents',`pipeline-${stage}.md`),`---\nname: pipeline-${stage}\ndescription: ${stage}\ntools: read,write,bash\n---\n按冻结契约执行并正式提交。`)
 writeFileSync(join(workspace,'.dawn/agents/receiver.md'),'---\nname: receiver\ndescription: evidence receiver\ntools: read\n---\n只读确认引用背景；引用不代表当前文件已验证，不修改文件。\n')
 await 在项目里开会话(page)
 const send=async(text:string)=>{await page.locator('main.main .composer textarea').fill(text);await page.getByRole('button',{name:'发送',exact:true}).click()}
 await send('科研流水线验收：保留原始样本，单位 synthetic；只按已确认方法分析合成数据。')
 let owner='',team:any
 await expect.poll(()=>{try{for(const id of readdirSync(join(workspace,'.dawn/sessions'))){const dir=join(workspace,'.dawn/sessions',id),tid=readFileSync(join(dir,'teams/current'),'utf8').trim(),value=JSON.parse(readFileSync(join(dir,'teams',tid,'team.json'),'utf8'));if(value.pipeline){owner=id;team=value;return value.pipeline.status}}}catch{}return undefined}).toBe('completed')
 await expect(page.locator('main.main').getByRole('button',{name:'停止',exact:true})).toHaveCount(0)
 await send('F11C list evidence sources')
 type Sources={messages:Array<{id:string;preview:string}>;route:{steps:Array<{id:string}>};receipts:Array<{childId:string;outputs:Array<{path:string;sha256:string;bytes:number}>}>}
 let sources:Sources|undefined
 await expect.poll(()=>{
  for(const request of requests){const body=(request as {body?:{messages?:Array<{role?:string;content?:unknown}>}}).body
   for(const message of body?.messages??[]){if(message.role!=='tool'||typeof message.content!=='string')continue
    try{const value=JSON.parse(message.content);if(Array.isArray(value.messages)&&Array.isArray(value.receipts)&&value.route)sources=value}catch{}
   }
  }
  return !!sources
 }).toBe(true)
 await expect(page.locator('main.main').getByRole('button',{name:'停止',exact:true})).toHaveCount(0)
 const selected=sources!.messages.find(m=>m.preview.includes('保留原始样本'))!,receipt=sources!.receipts.find(r=>r.outputs.some(v=>v.path==='results/pipeline.csv'))!
 expect(selected).toBeTruthy();expect(receipt).toBeTruthy();expect(sources!.route.steps.map(s=>s.id)).toContain('analysis')
 receiver.args={agent:'receiver',task:'确认收到已冻结证据；不得把历史版本当作当前内容。',handoff:{recentMessages:1,messageIds:[selected.id],routeStepId:'analysis',acceptedChildIds:[receipt.childId]}}
 // A historical reference must retain its accepted hash instead of adopting current changed bytes.
 writeFileSync(join(workspace,'results/pipeline.csv'),'user edit after acceptance\n')
 await send('F11C use selected frozen evidence')
 const parent=join(workspace,'.dawn/sessions',owner)
 let record:any,dir=''
 await expect.poll(()=>{
  try{const state=JSON.parse(readFileSync(join(parent,'orchestration/state.json'),'utf8'));record=state.children.find((c:any)=>c.kind==='subagent'&&c.label==='receiver');if(record){dir=join(parent,'subagents',record.address[0],record.address[1]);return record.state}}catch{}return undefined
 }).toBe('completed')
 const frozen=readFileSync(join(dir,'handoff.json'),'utf8'),capsule=JSON.parse(frozen)
 expect(capsule.version).toBe(2);expect(capsule.entries.map((e:any)=>e.id)).toEqual([selected.id]);expect(capsule.entries[0].text).toContain('保留原始样本')
 expect(capsule.references).toHaveLength(2);expect(capsule.references.find((r:any)=>r.kind==='receipt')).toMatchObject({childId:receipt.childId,state:'historical-current-unverified',versions:{outputs:receipt.outputs}})
 expect(capsule.references.find((r:any)=>r.kind==='route')).toMatchObject({stepId:'analysis',state:'record-not-approval'})
 expect(record.settings.scope.tools).toEqual(['read']);expect(record.handoffSha256).toBe(capsule.sha256)
 const transcript=readdirSync(join(dir,'transcript')).filter(f=>f.endsWith('.jsonl')).map(f=>readFileSync(join(dir,'transcript',f),'utf8')).join('\n')
 expect(transcript).toContain(capsule.sha256);expect(transcript).toContain('EcoAI 上下文交接');expect(readFileSync(join(workspace,'results/pipeline.csv'),'utf8')).toBe('user edit after acceptance\n')
 await 进坞(page,'团队');const overview=page.getByRole('region',{name:'运行总览',exact:true});await overview.getByRole('button',{name:'receiver',exact:true}).click();await overview.getByRole('tab',{name:'交接',exact:true}).click();await overview.locator('summary').filter({hasText:'已冻结交接'}).click()
 await expect(overview).toContainText('历史证据引用 2 项');await expect(overview).toContainText('历史版本尚未重新核验，不授予额外权限');await expect(overview).toContainText(receipt.outputs.find(v=>v.path==='results/pipeline.csv')!.sha256)
 await overview.locator('.run-handoff p').filter({hasText:receipt.outputs.find(v=>v.path==='results/pipeline.csv')!.sha256}).scrollIntoViewIfNeeded()
 await page.screenshot({path:join(out,'selected-evidence-handoff.png')});writeFileSync(join(out,'actual.json'),JSON.stringify({actualElectron:true,localhostInference:true,scientificValidation:false,sources,capsule,scope:record.settings.scope,pipeline:team.pipeline},null,2))
})
