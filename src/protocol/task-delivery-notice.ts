/** Exact drained task attempts only. An absent receipt is never evidence of success. */
import type {RunOverview} from './run-overview.js'
import {collaborationTaskKey} from './collaboration-settlement.js'
export function taskDeliveryNotice(snapshot:RunOverview,selection:string|undefined){
 const team=snapshot.team
 if(snapshot.source!=='live'||team?.captainSessionId!==snapshot.ownerSessionId)return
 const task=team.tasks.find(t=>collaborationTaskKey(team.id,t.id)===selection)
 if(!task?.attemptId||task.attempt<=0||task.status!=='failed'||task.receipt||task.contract?.submission!=='tool')return
 const run=snapshot.runs.find(r=>r.kind==='team'&&r.address.length===3&&r.address[0]===team.id&&r.phase==='drained'&&r.epoch>0&&r.resultEpoch===r.epoch&&r.state==='failed'&&(()=>{
  const matches=(binding:typeof r.taskAttempt)=>binding?.teamId===team.id&&binding.taskId===task.id&&binding.attempt===task.attempt&&binding.attemptId===task.attemptId
  if(r.taskAttempt)return matches(r.taskAttempt)
  const started=snapshot.history?.events.filter(event=>event.type==='started'&&event.childId===r.id&&event.epoch===r.epoch)??[]
  return started.length===1&&matches(started[0]?.taskAttempt)
 })())
 if(run?.observation?.submissionAttempts!==0)return
 return task.contract.resultType==='review'?'review-unsubmitted':'task-unsubmitted'
}
