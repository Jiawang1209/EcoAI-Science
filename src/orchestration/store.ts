import {TaskSettingsSchema,TaskReceiptSchema,type TaskSettings,type TaskReceipt} from '../protocol/task-contract.js'
import {TaskTraceSchema,type TaskTrace} from '../protocol/task-trace.js'
/** Durable, parent-scoped identities and execution facts. Pi remains the transcript owner. */
import {createHash, randomUUID} from 'node:crypto'
import {existsSync, mkdirSync, readFileSync, renameSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {z} from 'zod'
import {TaskObservationSchema, type TaskObservation} from '../protocol/task-observation.js'
import {RunActivitySchema, RunTimingSchema, RunEventSchema, stageTimingKey, type RunEvent, type ExecutionStage, type LockOwner} from '../protocol/run-explanation.js'
import {USAGE_FIELDS,AgentUsageTotalsSchema} from '../protocol/agent-usage-totals.js'
import {initialUsageTotals, projectUsageTotals, settleUsageTotals} from './agent-usage-totals.js'
import {BudgetRecordSchema, initialBudget, budgetView, budgetBlock, chargeObservation, setBudgetLimits} from './budget.js'
import type {RunBudgetLimits} from '../protocol/run-budget.js'

export const ChildKindSchema = z.enum(['subagent', 'team', 'bot'])
export type ChildKind = z.infer<typeof ChildKindSchema>
export const RunStateSchema = z.enum(['idle', 'queued', 'running', 'completed', 'failed', 'cancelled', 'interrupted'])
export type RunState = z.infer<typeof RunStateSchema>
export const OutcomeSchema = z.object({ok: z.boolean(), output: z.string(), error: z.string().optional(), receipt: TaskReceiptSchema.optional(), trace: TaskTraceSchema.optional(), observation: TaskObservationSchema.optional()}).strict()
export interface Outcome {ok: boolean; output: string; error?: string; observation?: TaskObservation; receipt?: TaskReceipt; trace?: TaskTrace}
const ChildSchema = z.object({
  id: z.string(), kind: ChildKindSchema, address: z.array(z.string().min(1)).min(1).max(8),
  label: z.string().min(1), paused: z.boolean().optional(), state: RunStateSchema, epoch: z.number().int().nonnegative(),
  resultEpoch: z.number().int().nonnegative().optional(), settings: TaskSettingsSchema.optional(),
  updatedAt: z.number().finite(), reason: z.string().optional(), result: OutcomeSchema.optional(),
  activity: RunActivitySchema.optional(), timing: RunTimingSchema.optional(), usageTotals: AgentUsageTotalsSchema.optional(),
  handoffSha256: z.string().regex(/^[a-f0-9]{64}$/).nullable().optional(),
}).strict()
export type ChildRecord = z.infer<typeof ChildSchema>
const MessageSchema = z.object({
  id: z.string(), childId: z.string(), requestId: z.string().min(1).max(512), text: z.string().min(1).max(64 * 1024),
  mode: z.enum(['start', 'continue']), status: z.enum(['queued', 'running', 'completed', 'failed', 'cancelled', 'interrupted']),
  notify: z.boolean(), createdAt: z.number().finite(), updatedAt: z.number().finite(),
  outcome: OutcomeSchema.optional(), deliveredAt: z.number().finite().optional(),
}).strict()
export type ChildMessage = z.infer<typeof MessageSchema>
export const OrchestrationStateSchema = z.object({
  version: z.literal(1), ownerSessionId: z.string().min(1), children: z.array(ChildSchema), messages: z.array(MessageSchema).default([]),
  events: z.array(RunEventSchema).max(256).optional(), eventSequence: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).optional(), historyTruncated: z.boolean().optional(), budget: BudgetRecordSchema.optional(),
}).strict()
type State = z.infer<typeof OrchestrationStateSchema>
function appendEvent(state:State,event:Omit<RunEvent,'seq'|'at'>):void{
 const seq=(state.eventSequence??0)+1
 state.eventSequence=seq
 const events=state.events??=[]
 events.push(RunEventSchema.parse({...event,seq,at:Date.now()}))
 if(events.length>256){events.splice(0,events.length-256);state.historyTruncated=true}
}
function finishActivity(child:ChildRecord):void{
 if(!child.activity)return
 const key=stageTimingKey(child.activity.stage),timing=child.timing??={}
 timing[key]=(timing[key]??0)+Math.max(0,Date.now()-child.activity.since)
 delete child.activity
}



/** Backend addresses are data, never filesystem paths supplied by a model. */
export function childIdentity(kind: ChildKind, address: readonly string[], ownerSessionId: string): string {
  return `child-${createHash('sha256').update(JSON.stringify([ownerSessionId, kind, address])).digest('hex').slice(0, 32)}`
}

function messageIdentity(childId: string, requestId: string): string {
  return `message-${createHash('sha256').update(JSON.stringify([childId, requestId])).digest('hex').slice(0, 32)}`
}

/** Shared strict parsing, without constructor recovery or filesystem writes. */
export function parseOrchestrationState(value: unknown, ownerSessionId: string): State {
  try {
    const state = OrchestrationStateSchema.parse(value)
    if (state.ownerSessionId !== ownerSessionId) throw new Error('owner mismatch')
    const children = new Set<string>(), messages = new Set<string>()
    for (const child of state.children) {
      if (child.id !== childIdentity(child.kind, child.address, ownerSessionId) || children.has(child.id)) throw new Error('invalid or duplicate child identity')
      if(child.resultEpoch!==undefined&&(!child.result||child.resultEpoch>child.epoch))throw new Error('invalid result epoch binding')
      children.add(child.id)
    }
    for (const message of state.messages) {
      if (!children.has(message.childId) || messages.has(message.id) || message.id !== messageIdentity(message.childId, message.requestId)) throw new Error('invalid message identity')
      messages.add(message.id)
    }
    for (const child of state.children) if (child.usageTotals?.lastSettledEpoch !== undefined && child.usageTotals.lastSettledEpoch > child.epoch) throw new Error('invalid settled usage epoch')
    let sequence=0
    for (const event of state.events??[]) {
      const child=event.childId?state.children.find(c=>c.id===event.childId):undefined
      if(event.seq<=sequence||event.seq>(state.eventSequence??0)||event.childId&&!child||event.epoch!==undefined&&(!child||event.epoch>child.epoch))throw new Error('invalid event identity or order')
      sequence=event.seq
    }
    const activeIds=new Set<string>()
    for(const active of state.budget?.active??[]){
      const child=state.children.find(c=>c.id===active.childId)
      if(!child||child.epoch!==active.epoch||activeIds.has(active.childId))throw new Error('invalid budget execution identity')
      activeIds.add(active.childId)
    }
    if(state.budget&&(state.budget.active.length+state.budget.unknownRuns>state.budget.consumedRuns||state.budget.legacyRuns>state.budget.unknownRuns))throw new Error('invalid budget accounting')
    return state
  } catch (error) {throw new Error(`Cannot open orchestration state: ${error instanceof Error ? error.message : String(error)}`, {cause: error})}
}

export class OrchestrationStore {
  private state: State
  private readonly directory: string
  private readonly file: string

  constructor(readonly sessionDir: string, readonly ownerSessionId: string) {
    this.directory = join(sessionDir, 'orchestration')
    this.file = join(this.directory, 'state.json')
    try {
      this.state = parseOrchestrationState(existsSync(this.file) ? JSON.parse(readFileSync(this.file, 'utf8')) : {version: 1, ownerSessionId, children: []}, ownerSessionId)
    } catch (error) {throw new Error(`Cannot open orchestration state: ${error instanceof Error ? error.message : String(error)}`, {cause: error})}
    if (this.state.budget?.active.length || this.state.messages.some(message => message.status === 'running') || this.state.children.some(child => child.state === 'running' || child.state === 'queued')) {
      this.change(state => {
        if(state.budget?.active.length){
          for(const active of state.budget.active){const child=state.children.find(c=>c.id===active.childId)!;child.usageTotals=settleUsageTotals(child.usageTotals,active.epoch)}
          state.budget.unknownRuns+=state.budget.active.length;state.budget.active=[];state.budget.revision++
        }
        for (const message of state.messages) if (message.status === 'running') {
          const owner = state.children.find(child => child.id === message.childId)
          if (owner) owner.paused = true
          message.status = 'interrupted'
          message.outcome = {ok: false, output: '', error: '执行被宿主重启中断，可能已有文件副作用；请核对后发送新的继续指令，未自动重放。'}
          message.updatedAt = Date.now()
        }
        for (const child of state.children) if (child.state === 'running' || child.state === 'queued') {
          delete child.activity
          appendEvent(state,{type:'recovered',childId:child.id,epoch:child.epoch,state:'interrupted'})
          child.state = 'interrupted'
          child.reason = '宿主已重启，执行状态 interrupted；请核对已有产物后再继续，未自动重放。'
          child.updatedAt = Date.now()
        }
      })
    }
  }

  list(): ChildRecord[] {return structuredClone(this.state.children)}
  get(id: string): ChildRecord | undefined {return this.list().find(child => child.id === id)}

  history(){return{events:structuredClone(this.state.events??[]),truncated:this.state.historyTruncated??false}}
  budget(){return budgetView(this.state.budget??initialBudget(this.state.children))}
  configureBudget(limits:RunBudgetLimits,expectedRevision:number){
    this.change(state=>{const budget=state.budget??=initialBudget(state.children);setBudgetLimits(budget,limits,expectedRevision);appendEvent(state,{type:'budget-configured'})})
    return this.budget()
  }
  /** The epoch and its charge are one atomic write before dispatch. */
  beginRun(id:string):number{
    let epoch=0
    this.change(state=>{
      const child=state.children.find(c=>c.id===id);if(!child)throw new Error('Unknown child')
      const budget=state.budget??=initialBudget(state.children)
      const blocked=budgetBlock(budget);if(blocked)throw new Error(blocked.message)
      if(budget.active.some(active=>active.childId===id))throw new Error('Child is already budgeted in flight')
      epoch=++child.epoch;child.state='running';child.reason='';child.updatedAt=Date.now()
      budget.consumedRuns++;budget.startedAt??=Date.now();budget.active.push({childId:id,epoch});budget.revision++
      appendEvent(state,{type:'started',childId:id,epoch,state:'running'})
    })
    return epoch
  }
  /** A settled epoch can charge only once; late or duplicate settlement is rejected. */
  settleRun(id:string,epoch:number,outcome:Outcome,cancelled:boolean):void{
    this.change(state=>{
      const child=state.children.find(c=>c.id===id),budget=state.budget,index=budget?.active.findIndex(active=>active.childId===id&&active.epoch===epoch)??-1
      if(!child||child.epoch!==epoch||!budget||index<0)throw new Error('Stale or already settled budget epoch')
      budget.active.splice(index,1);chargeObservation(budget,outcome.observation)
      child.usageTotals=settleUsageTotals(child.usageTotals,epoch,outcome.observation)
      finishActivity(child);child.resultEpoch=epoch;child.state=cancelled?'cancelled':outcome.ok?'completed':'failed';child.result=outcome;child.reason=outcome.error??'';child.updatedAt=Date.now()
      appendEvent(state,{type:'settled',childId:id,epoch,state:child.state})
    })
  }

  observeStage(id:string,epoch:number,stage:ExecutionStage,blockers?:LockOwner[],unknownBlockers?:boolean,resources?:string[]):boolean{
    const child=this.get(id)
    if(!child||child.epoch!==epoch||child.state!=='running')return false
    const detail={stage,...(blockers?.length?{blockers}:{}),...(unknownBlockers?{unknownBlockers:true}:{}),...(resources?.length?{resources}:{})}
    if(child.activity&&JSON.stringify({...child.activity,since:undefined})===JSON.stringify(detail))return false
    this.change(state=>{const current=state.children.find(c=>c.id===id)!;finishActivity(current);current.activity={...detail,since:Date.now()};appendEvent(state,{type:'stage',childId:id,epoch,...detail})})
    return true
  }

  recordEvent(event:Omit<RunEvent,'seq'|'at'>):void{
    if(event.childId){const child=this.get(event.childId);if(!child||event.epoch!==undefined&&event.epoch!==child.epoch)return}
    this.change(state=>appendEvent(state,event))
  }


  register(kind: ChildKind, address: readonly string[], label: string): ChildRecord {
    const id = childIdentity(kind, address, this.ownerSessionId)
    const existing = this.get(id)
    if (existing) {
      if (existing.label !== label) throw new Error(`Child identity conflict: ${id}`)
      return existing
    }
    const child = ChildSchema.parse({id, kind, address: [...address], label, state: 'idle', epoch: 0, updatedAt: Date.now(), usageTotals: initialUsageTotals()})
    this.change(state => {state.children.push(child);appendEvent(state,{type:'registered',childId:id,epoch:0})})
    return structuredClone(child)
  }

  update(id: string, patch: Partial<Pick<ChildRecord, 'state' | 'epoch' | 'reason' | 'result' | 'paused'>>, expectedEpoch?: number): ChildRecord {
    const child = this.get(id)
    if (!child) throw new Error(`Unknown child in this parent session: ${id}`)
    if (expectedEpoch !== undefined && child.epoch !== expectedEpoch) throw new Error(`Stale child epoch: ${id}`)
    const next = ChildSchema.parse({...child, ...patch, updatedAt: Date.now()})
    if(patch.result)next.resultEpoch=next.epoch
    else if(patch.state==='queued'||patch.state==='cancelled')delete next.resultEpoch
    this.change(state => {
      if(patch.state&&patch.state!==child.state||patch.epoch!==undefined&&patch.epoch!==child.epoch){
        if(patch.state!=='running')finishActivity(next)
        appendEvent(state,{type:patch.state==='running'?'started':patch.state==='queued'?'queued':'settled',childId:id,epoch:next.epoch,state:next.state})
      }
      state.children[state.children.findIndex(item => item.id === id)] = next
    })
    return next
  }

  messages(): ChildMessage[] {return structuredClone(this.state.messages)}
  message(id: string): ChildMessage | undefined {return this.messages().find(message => message.id === id)}

  /** An external legacy resume proves earlier history, never its counts or token values. */
  markUsageHistoryLegacy(id:string):void{
    const child=this.get(id);if(!child)throw new Error('Unknown child')
    if(child.usageTotals?.legacyHistory)return
    this.change(state=>{const current=state.children.find(child=>child.id===id)!,totals=projectUsageTotals(current.usageTotals);current.usageTotals={...totals,legacyHistory:true,partial:[...USAGE_FIELDS]}})
  }

  /** Bind once, before admission; neither retries nor followups may widen a persisted task. */
  bindTask(id: string, settings: TaskSettings): TaskSettings {
    const parsed=TaskSettingsSchema.parse(settings), child=this.get(id)
    if(!child)throw new Error('Unknown child')
    if(child.settings){
      if(JSON.stringify(child.settings)!==JSON.stringify(parsed))throw new Error('任务设置已冻结，不能修改契约或权限')
      return child.settings
    }
    this.change(state=>{state.children.find(item=>item.id===id)!.settings=parsed})
    return structuredClone(parsed)
  }

  bindHandoff(id: string, sha256: string | null): ChildRecord {
    const child = this.get(id)
    if (!child) throw new Error(`Unknown child in this parent session: ${id}`)
    if (child.handoffSha256 !== undefined) {
      if (child.handoffSha256 !== sha256) throw new Error('交接绑定与运行记录冲突')
      return child
    }
    const next = ChildSchema.parse({...child, handoffSha256: sha256, updatedAt: Date.now()})
    this.change(state => {state.children[state.children.findIndex(child => child.id === id)] = next})
    return structuredClone(next)
  }

  enqueue(childId: string, requestId: string, text: string, notify: boolean, mode: 'start' | 'continue' = 'continue', resumeChild = false): ChildMessage {
    if (!this.get(childId)) throw new Error(`Unknown child in this parent session: ${childId}`)
    const id = this.messageIdentity(childId, requestId)
    const existing = this.message(id)
    if (existing) {
      if (existing.text !== text || existing.notify !== notify || existing.mode !== mode) throw new Error(`Message requestId conflict: ${requestId}`)
      return existing
    }
    const now = Date.now()
    const message = MessageSchema.parse({id, childId, requestId, text, notify, mode, status: 'queued', createdAt: now, updatedAt: now})
    this.change(state => {
      state.messages.push(message)
      // Receiving a new instruction and lifting the previous pause are one
      // transaction. A crash must not strand an acknowledged new request.
      if (resumeChild) {
        const child = state.children.find(child => child.id === childId)!
        child.paused = false
        child.updatedAt = now
      }
    })
    return structuredClone(message)
  }

  updateMessage(id: string, patch: Partial<Pick<ChildMessage, 'status' | 'outcome' | 'deliveredAt'>>): ChildMessage {
    const previous = this.message(id)
    if (!previous) throw new Error(`Unknown orchestration message: ${id}`)
    const next = MessageSchema.parse({...previous, ...patch, updatedAt: Date.now()})
    this.change(state => {state.messages[state.messages.findIndex(message => message.id === id)] = next})
    return next
  }

  private messageIdentity(childId: string, requestId: string): string {
    return messageIdentity(childId, requestId)
  }

  private change(mutate: (state: State) => void): void {
    const next = structuredClone(this.state)
    mutate(next)
    parseOrchestrationState(next, this.ownerSessionId)
    mkdirSync(this.directory, {recursive: true})
    const temporary = join(this.directory, `.state-${process.pid}-${randomUUID()}.tmp`)
    writeFileSync(temporary, JSON.stringify(next, null, 2), {mode: 0o600})
    renameSync(temporary, this.file)
    this.state = next
  }
}
