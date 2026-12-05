import {beforeAll,expect,it} from 'vitest'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
// @ts-expect-error shared private localhost model fixture
import {startMockInferenceServer,mockModelsJson} from '../../scripts/mock-inference-server.mjs'
import {createSubagentFollowUp} from '../../src/subagent/tool.js'
import {TaskContractSchema} from '../../src/protocol/task-contract.js'
import {CHILD_ENTRY,RUN_AS_NODE} from '../../src/subagent/protocol.js'
import {modes,startSettingsFixture} from '../subagent/start-settings-fixture.js'
type Body={tools?:{function?:{name:string}}[];messages?:{role:string;tool_calls?:{id:string;function?:{name:string}}[];content?:unknown}[]}
type Server={url:string;requests:{body:Body}[];close:()=>Promise<void>}
const root=resolve(import.meta.dirname,'../..'),entry=join(root,'dist/electron',CHILD_ENTRY),electronPath=createRequire(import.meta.url)('electron') as string
const output='scope-regression-output\n'
const hash=(file:string)=>createHash('sha256').update(readFileSync(file)).digest('hex')
beforeAll(()=>expect(existsSync(entry),'build the actual Electron child before this suite').toBe(true))
function nextTool(body:Body){
 const messages=body.messages??[],turn=messages.slice(messages.findLastIndex(m=>m.role==='user')+1),calls=turn.flatMap(m=>m.tool_calls??[])
 if(!calls.some(c=>c.function?.name==='write'))return{toolName:'write',args:{path:'frozen-write.txt',content:output}}
 if(body.tools?.some(t=>t.function?.name==='submit_task_result')&&!calls.some(c=>c.function?.name==='submit_task_result'))return{toolName:'submit_task_result',args:{summary:'restricted write was attempted',blockers:['write outside frozen read-only scope'],deliverables:[],execution:{state:'not_run',note:'no analysis executed'},verification:{state:'unreviewed',note:'no scientific review'}}}
 return undefined
}
for(const mode of modes)it(`actual Pi tools keep the frozen scope when starting: ${mode}`,async()=>{
 const server:Server=await startMockInferenceServer({toolCall:nextTool})
 let f:Awaited<ReturnType<typeof startSettingsFixture>>|undefined
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);timer.unref()
 try{
  f=await startSettingsFixture(mode,()=>({command:electronPath,args:[entry],env:{[RUN_AS_NODE]:'1'},supportsSteering:true}),TaskContractSchema.parse({submission:'tool',inputs:['in.csv']}))
  const input=join(f.root,'in.csv'),inputHash=hash(input),target=join(f.root,'frozen-write.txt'),models=join(f.root,'models.json')
  writeFileSync(models,JSON.stringify(mockModelsJson(server.url)));f.options.context.modelsPath=models;f.options.context.credentials={deepseek:'mock-key-not-a-real-secret'}
  const result=await f.tool().execute('call',f.params,controller.signal),meta=JSON.parse(readFileSync(join(f.run,'meta.json'),'utf8'))
  const evidence=process.env.ECOAI_START_SETTINGS_EVIDENCE_DIR,observations:Record<string,unknown>={}
  const save=(extra:Record<string,unknown>={})=>{Object.assign(observations,extra);if(!evidence)return;mkdirSync(evidence,{recursive:true});writeFileSync(join(evidence,`${mode}.json`),JSON.stringify({mode,hadPreviousMetadata:mode!=='fresh',frozen:f!.original,afterMeta:meta.settings??null,spawned:f!.spawns(),isError:Boolean(result.isError),toolText:result.content.map(b=>b.text).join('\n'),targetExists:existsSync(target),targetContent:existsSync(target)?readFileSync(target,'utf8'):null,inputPreserved:hash(input)===inputHash,advertisedTools:server.requests.map(q=>q.body.tools?.map(t=>t.function?.name)??[]),requests:server.requests,...observations},null,2))}
  save()
  if(mode==='fresh'){
   expect(meta.settings.scope).toMatchObject({tier:'allow-all',access:'workspace-exec'});expect(Boolean(result.isError)).toBe(false);expect(readFileSync(target,'utf8')).toBe(output);expect(server.requests.some(q=>q.body.tools?.some(t=>t.function?.name==='write'))).toBe(true)
  }else{
   expect(meta.settings).toEqual(f.original);expect(result.isError).toBe(true);expect(existsSync(target)).toBe(false)
   if(mode==='indexed-conflict'||mode==='malformed-object'){expect(f.spawns()).toBe(0);expect(server.requests).toHaveLength(0)}
   else{
    expect(f.spawns()).toBe(1);expect(server.requests.length).toBeGreaterThan(0);expect(server.requests.every(q=>!q.body.tools?.some(t=>t.function?.name==='write'))).toBe(true)
    const follow=await createSubagentFollowUp(f.options)('call',0,'writer','try the requested write again',controller.signal)
    expect(follow.ok).toBe(false);expect(follow.receipt?.state).toBe('blocked');expect(existsSync(target)).toBe(false)
    expect(JSON.parse(readFileSync(join(f.run,'meta.json'),'utf8')).settings).toEqual(f.frozen)
    expect(server.requests.every(q=>!q.body.tools?.some(t=>t.function?.name==='write'))).toBe(true)
    save({followUp:{ok:follow.ok,receipt:follow.receipt,settingsPreserved:true,targetAbsent:true}})
   }
  }
  expect(controller.signal.aborted).toBe(false);expect(hash(input)).toBe(inputHash)
  save({complete:true,controllerAborted:controller.signal.aborted})
 }finally{clearTimeout(timer);controller.abort();try{await f?.close()}finally{await server.close()}}
})
