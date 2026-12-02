/** Shared dev:mock/Electron scenario: imitate model decisions, never perform the tool effects here. */
export function taskContractMockTool(body) {
 const messages=body.messages??[]
 const text=messages.filter(m=>m.role==='user').map(m=>typeof m.content==='string'?m.content:JSON.stringify(m.content)).join('\n')
 const names=new Set((body.tools??[]).map(t=>t.function?.name))
 if(text.includes('ECOAI_READONLY_HOLD')&&names.has('read')&&names.has('submit_task_result'))return{toolName:'read',args:{path:'hold.txt'},responseDelayMs:15000}
 const mode=text.match(/ECOAI_TASK_CONTRACT_(write|read-only|execution|missing-input|review)/)?.[1]
 if(!mode)return undefined
 if(!names.has('submit_task_result'))return undefined
 const turn=messages.slice(messages.findLastIndex(m=>m.role==='user')+1)
 const calls=turn.flatMap(m=>m.tool_calls??[])
 const has=name=>calls.some(c=>c.function?.name===name)
 const usage={prompt_tokens:12,completion_tokens:8,total_tokens:20}
 if(!has('write')&&!has('bash')&&!has('read')) {
  if(mode==='review')return{toolName:'read',args:{path:'in.csv'},usage}
  if(mode==='execution')return {toolName:'bash',args:{command:"mkdir -p results && printf 'executed\\n' > results/contract.txt"},usage}
  // A read-only worker deliberately attempts a forbidden effect through the real tool gate.
  return {toolName:'write',args:{path:'results/contract.txt',content:'contract output\n'},usage}
 }
 if(!has('submit_task_result')) {
  const shell=calls.find(c=>c.function?.name==='bash'),read=calls.find(c=>c.function?.name==='read')
  if(mode==='review')return{toolName:'submit_task_result',usage,args:{summary:'已读取声明输入',blockers:[],deliverables:[],execution:{state:'not_run',note:'未执行分析代码'},verification:{state:'reviewed',note:'真实读取当前声明文件',toolCallIds:[read.id]},data:{kind:'review',verdict:'pass',findings:[],reviewedPaths:['in.csv']}}}
  return {toolName:'submit_task_result',usage,args:{summary:mode==='read-only'?'只读范围已阻止写入':'已交付声明文件',blockers:mode==='read-only'?['写入超出只读任务范围']:[],deliverables:mode==='read-only'?[]:[{path:'results/contract.txt'}],execution:mode==='execution'?{state:'completed',note:'真实 shell 完成',toolCallIds:[shell.id]}:{state:'not_run',note:'未执行分析代码'},verification:{state:'unreviewed',note:'未作科学审阅'}}}
 }
 return undefined
}
