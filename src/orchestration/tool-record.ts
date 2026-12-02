import {createHash} from 'node:crypto'
import {taskEvidenceTag} from './task-submission.js'
import {basename} from 'node:path'
import type {SessionEntry} from '@earendil-works/pi-coding-agent'
import type {RouteToolEvidence} from '../runtime/analysis-route-evidence.js'
import {ToolRecordRefSchema,type ToolRecordRef} from '../protocol/tool-record.js'

/** Capture coordinates from the current invocation only. No second copy of tool payloads. */
export function bindToolRecords(records:readonly RouteToolEvidence[],entries:readonly SessionEntry[],file:string|undefined,hasHostTags=false):RouteToolEvidence[]{
 if(!file)return [...records]
 const calls=new Map<string,{id:string;index:number;name:string;input:unknown}|null>()
 const results=new Map<string,{id:string;index:number;name:string;error:boolean;content:unknown}|null>()
 const counts=new Map<string,number>()
 for(const [index,entry] of entries.entries()){
  if(entry.type!=='message')continue
  const msg=entry.message
  if(msg.role==='assistant')for(const call of msg.content)if(call.type==='toolCall')
   calls.set(call.id,calls.has(call.id)?null:{id:entry.id,index,name:call.name,input:call.arguments})
  if(msg.role==='toolResult')results.set(msg.toolCallId,results.has(msg.toolCallId)?null:{id:entry.id,index,name:msg.toolName,error:msg.isError,content:msg.content})
 }
 for(const record of records)counts.set(record.toolCallId,(counts.get(record.toolCallId)??0)+1)
 return records.map(record=>{
  const call=calls.get(record.toolCallId),result=results.get(record.toolCallId)
  if(counts.get(record.toolCallId)!==1||!call||!result||call.index>=result.index||call.name!==record.name||result.name!==record.name||result.error!==(record.status==='error'))return record
  const ref=ToolRecordRefSchema.safeParse({file:basename(file),callEntry:call.id,resultEntry:result.id,payloadSha256:payloadFingerprint(call.input,result.content),...(hasHostTags?{evidenceTagSha256:sha256(hostSuffix(result.content,taskEvidenceTag(record)))}:{})})
  return ref.success?{...record,transcriptRef:ref.data}:record
 })
}

const sha256=(text:string)=>createHash('sha256').update(text).digest('hex')
const payloadFingerprint=(input:unknown,content:unknown)=>sha256(JSON.stringify([input,content]))
/** Only the wrapper's exact evidence tag may authorize the adjacent reminder as host text. */
function hostSuffix(content:unknown,tag:string):string {
 if(!Array.isArray(content))return tag
 const last=content.at(-1),previous=content.at(-2)
 if(previous?.type==='text'&&previous.text===tag&&last?.type==='text'&&typeof last.text==='string'&&last.text.startsWith('[task_delivery_status] ')){
  const suffix=tag+'\n'+last.text
  if(suffix.length<=4096)return suffix
 }
 return tag
}
