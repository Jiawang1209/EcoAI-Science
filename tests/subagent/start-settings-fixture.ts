import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {captureFileVersions} from '../../src/artifacts/task-versions.js'
import {createSubagentTool,type SubagentToolOptions} from '../../src/subagent/tool.js'
import {resolveTaskSettings} from '../../src/subagent/task-tools.js'
import {TaskContractSchema,TaskSettingsSchema,type TaskContract} from '../../src/protocol/task-contract.js'
import {OrchestrationStore} from '../../src/orchestration/store.js'
import {OrchestrationService} from '../../src/orchestration/service.js'
export const modes=['metadata-only','indexed','indexed-conflict','malformed-object','fresh'] as const
export type Mode=typeof modes[number]
export async function startSettingsFixture(mode:Mode,childOf:SubagentToolOptions['childOf'],contract:TaskContract=TaskContractSchema.parse({inputs:['in.csv']})){
 const root=mkdtempSync(join(tmpdir(),'ecoai-start-settings-')),run=join(root,'subagents','call','0')
 let service:OrchestrationService|undefined
 try{
  mkdirSync(join(root,'.dawn/agents'),{recursive:true});writeFileSync(join(root,'.dawn/agents/writer.md'),'---\nname: writer\ndescription: private settings fixture\ntools: read, write, bash\n---\nFollow frozen settings.\n')
  writeFileSync(join(root,'in.csv'),'x\n1\n2\n')
  const frozen=TaskSettingsSchema.parse({...resolveTaskSettings(contract,'deny-risky',['read']),versions:{version:1,inputs:await captureFileVersions(root,contract.inputs)}})
  const original=mode==='malformed-object'?{...frozen,scope:{version:1,tier:'deny-risky'}}:frozen
  if(mode!=='fresh'){mkdirSync(run,{recursive:true});writeFileSync(join(run,'meta.json'),JSON.stringify({agent:'writer',task:'original task',status:'ok',startedAt:1,settings:original,result:{text:'original result'}}))}
  service=new OrchestrationService(new OrchestrationStore(root,'owner'))
  if(mode.startsWith('indexed')){const c=service.register('subagent',['call','0'],'writer');service.store.bindTask(c.id,frozen)}
  let spawns=0
  const options:SubagentToolOptions={sessionId:'owner',projectRoot:root,taskPolicy:()=> 'allow-all',emit:()=>{},...(mode.startsWith('indexed')?{orchestration:service}:{}),context:{cwd:root,provider:'deepseek',model:'deepseek-flash',agentDirOf:()=>run},childOf:spec=>{spawns++;return childOf(spec)}}
  const params={agent:'writer',task:'exercise frozen start settings',...(mode==='indexed-conflict'?{contract:TaskContractSchema.parse({access:'workspace-write',inputs:['in.csv'],outputs:['frozen-write.txt']})}:{})}
  return{root,run,frozen,original,service,options,params,tool:()=>createSubagentTool(options),spawns:()=>spawns,close:async()=>{try{await service!.close()}finally{rmSync(root,{recursive:true,force:true})}}}
 }catch(error){try{await service?.close()}finally{rmSync(root,{recursive:true,force:true})}throw error}
}
