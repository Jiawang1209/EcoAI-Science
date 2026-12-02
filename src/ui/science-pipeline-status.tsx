import {useStore} from '@nanostores/react'
import type {TeamSnapshot} from '../protocol/index.js'
import {t,tf,$lang} from './i18n/index.js'
function stateLabel(state:string){
 switch(state){
  case 'running':return t("进行中")
  case 'aggregating':return t("汇总中")
  case 'blocked':return t("受阻")
  case 'interrupted':return t("已中断，待核对恢复")
  case 'completed':return t("交付检查通过")
  case 'cancelled':return t("已取消")
  case 'pending':return t("等待执行")
  default:return state
 }
}
function stageLabel(stage:string){switch(stage){case 'check':return t("数据核查");case 'analyze':return t("分析执行");case 'review':return t("审阅");default:return stage}}
export function SciencePipelineStatus({pipeline:p,tasks=[],batch:b}:{pipeline?:TeamSnapshot['pipeline'];tasks?:TeamSnapshot['tasks'];batch?:TeamSnapshot['scienceBatch']}){
 useStore($lang)
 if(!p)return null
 const current=tasks.filter(task=>!task.reusedFrom&&(b?(b.taskIds?.includes(task.id)??true):p.taskIds.includes(task.id)))
 const observations=current.flatMap(task=>task.observation?[task.observation]:[])
 const fields=['input','output','cacheRead','cacheWrite'] as const
 const tokens=observations.reduce((sum,o)=>sum+fields.reduce((n,k)=>n+(o.usage?.[k]??0),0),0)
 const hasUsage=observations.some(o=>fields.some(k=>o.usage?.[k]!==undefined))
 const partial=current.some(task=>['completed','failed','cancelled'].includes(task.status)&&(!task.observation?.usage||fields.some(k=>task.observation!.usage![k]===undefined||task.observation!.usage!.partial?.includes(k))))
 return <p className="hint science-pipeline-status" role="status">
  {b?tf("科研批量：{0}@{1} · 并发上限 {2} · 活动 {3} · 已完成 {4}/{5} · {6}",b.template.id,b.template.version,b.concurrency??1,b.active??(b.status==='running'?1:0),b.completed,b.total,stateLabel(b.status)):t("科研流程：")}
  {' · '}{stageLabel(p.stage)}{' · '}{tf("修正 {0}/{1} · {2}",p.round,p.maxRevisions,stateLabel(p.status))}
  {(b?b.status==='completed':p.status==='completed')&&p.routeSync==='pending'?<> · {t("正在核验内容与写回路线")}</>:null}
  {' · '}{p.contentVersionBound?t("内容版本已绑定"):t("旧记录未绑定内容版本")}
  {p.routeSync==='conflict'?<> · {t("内容或路线版本冲突，结果待核对合并")}</>:null}
  {observations.length?<span> · {tf("阶段耗时 {0} ms · 提交 {1} 次 · 格式退回 {2} 次",Math.round(observations.reduce((n,o)=>n+o.elapsedMs,0)),observations.reduce((n,o)=>n+o.submissionAttempts,0),observations.reduce((n,o)=>n+o.invalidSubmissions,0))}{' · '}{hasUsage?tf("可见 token {0}",tokens):t("token 未知")}{partial?<> · {t("用量覆盖不完整，缺失字段保持未知")}</>:null}</span>:null}
  {b?.concurrency===2?<span> · {tf("各项：{0}",b.items.map(item=>`${item.label} ${item.stage?stageLabel(item.stage)+' / ':''}${stateLabel(item.status)}`).join('；'))}</span>:null}
  {b?.status==='completed'?<span> · {tf("汇总：{0}",b.summaryOutputs.join('、'))}</span>:null}
  {(b?.reason??p.reason)?<span data-authored="1"> · {b?.reason??p.reason}</span>:null}
 </p>
}
