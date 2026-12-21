import {scienceTemplateScenario} from './mock-science-template.mjs'
/** Desktop fixture wrapper: creates route/batch via real model-facing tools. */
export function scienceBatchScenario(mode='pass',options={}){
 const botExecutors=options.botExecutors===true
 const incremental=mode==='incremental',parallel=mode==='parallel',independent=incremental||parallel,wrong=incremental?['other.csv']:[]
 const numeric=mode==='numeric-error'||independent,basicWrong=mode==='basic-error'
 const validation={version:1,column:'x',metric:'mean',unit:'m',missing:'block',absoluteTolerance:1e-9}
 const child=scienceTemplateScenario({mode:mode==='numeric-error'||basicWrong?'wrong-numeric':'pass',wrongInputs:wrong}),text=v=>typeof v==='string'?v:Array.isArray(v)?v.map(x=>x.text??'').join(''):JSON.stringify(v??'')
 const result=(ms,call)=>{
  if(!botExecutors)return JSON.parse(text(ms.findLast(m=>m.role==='tool')?.content))
  if(!call?.id)throw Error('Bot fixture requires a tool call ID')
  const response=ms.findLast(m=>m.role==='tool'&&m.tool_call_id===call.id)
  if(!response)throw Error('Bot fixture missing correlated tool result')
  return JSON.parse(text(response.content))
 }
 const selectExecutors=(ms,calls)=>{
  const roster=result(ms,calls.findLast(c=>c.function?.name==='bot_list'))
  if(!Array.isArray(roster))throw Error('Bot roster must be an array')
  const executors=Object.fromEntries([['check','科研数据核查'],['analyze','科研分析执行'],['review','科研独立审阅']].map(([stage,role])=>{
   const matches=roster.filter(b=>b.role===role)
   if(matches.length!==1||typeof matches[0].id!=='string'||!matches[0].id.trim())throw Error(`Bot role ${role} requires exactly one nonempty ID`)
   return[stage,{botId:matches[0].id}]
  }))
  if(new Set(Object.values(executors).map(e=>e.botId)).size!==3)throw Error('Bot role IDs must be distinct')
  return executors
 }
 const startArgs=(route,executors)=>({routeId:route.routeId,revision:route.revision,stepId:'s',executors:executors??{check:{agent:'pipeline-check'},analyze:{agent:'pipeline-analyze'},review:{agent:'pipeline-review'}},instructions:'approved mean',template:{id:'tabular-ecology',version:1,language:'python',method:'mean',units:'m',missingValues:'block',...(numeric?{validation}:{})},items:[{id:'a',label:'样地 A',inputs:['in.csv'],...(numeric?{dataPath:'in.csv'}:{})},{id:'b',label:'样地 B',inputs:[independent?'other.csv':'in.csv'],...(numeric?{dataPath:independent?'other.csv':'in.csv'}:{})}],outputRoot:'results',maxRevisions:1,...(parallel?{concurrency:2}:{})})
 return{toolCall(body){const delegated=child.toolCall(body);if(delegated)return delegated
 const ms=body.messages??[],user=ms.findLastIndex(m=>m.role==='user'),prompt=text(ms[user]?.content)
 const turnCalls=ms.slice(user+1).flatMap(m=>m.role==='assistant'?m.tool_calls??[]:[])
 if(!turnCalls.length && prompt.includes('科研批量验收') && body.tools?.some(t=>t.function?.name==='todo_write') && !body.tools.some(t=>t.function?.name==='load_tools')){
  return {toolName:'todo_write',args:{todos:[
   {content:'核查并分析样本',status:'in_progress'},
   {content:'独立审阅并汇总结果',status:'pending'},
  ]}}
 }
 const calls=turnCalls.filter(call=>call.function?.name!=='todo_write'),last=calls.at(-1)
 const replay=incremental&&prompt.includes('局部重跑')
 if(!replay&&!prompt.includes('科研批量验收'))return undefined
 if(botExecutors&&!calls.some(c=>c.function?.name==='bot_list'))return{toolName:'bot_list',args:{}}
 const executors=botExecutors?selectExecutors(ms,calls):undefined,initial=!calls.length||(botExecutors&&last?.function?.name==='bot_list')
 if(replay){wrong.splice(0);if(initial)return{toolName:'science_batch_status',args:{}};if(last?.function?.name==='science_batch_status'){let source;try{source=result(ms,last)}catch(e){if(botExecutors)throw e;return undefined};return{toolName:'start_science_batch',args:{...startArgs(source.route,executors),reuseFrom:{teamId:source.teamId,stateRevision:source.batch.stateRevision}}}};return undefined}
 if(initial)return{toolName:'update_analysis_route',args:{expectedRevision:0,route:{title:'合成数据批量',goal:'approved mean',dataContext:['deterministic software test'],steps:[{id:'s',title:'mean',purpose:'approved mean',inputs:['in.csv'],outputs:[],dependencies:[],status:'pending',blockers:[],cases:[],deliverables:[],execution:{state:'not_run',note:'pending'},verification:{state:'unreviewed',note:'pending'},needsReview:true,notes:[]}]}}}
 if(last?.function?.name==='update_analysis_route'){let route;try{route=result(ms,last)}catch(e){if(botExecutors)throw e;return undefined};return{toolName:'start_science_batch',args:startArgs(route,executors)}}
 return undefined},reply(){return'批量状态与产物以宿主回执为准；本次为合成软件验收。'}}
}
