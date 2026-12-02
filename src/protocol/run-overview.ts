import {TeamSnapshotSchema} from './events.js'
import {TaskAttemptBindingSchema} from './run-explanation.js'
import {TaskReceiptSchema} from './task-contract.js'
import {TaskTraceSummarySchema} from './task-trace.js'
import {TaskObservationSchema} from './task-observation.js'
/** Read-only projection of parent-owned execution facts. */
import {z} from 'zod'
import {RunBudgetSchema} from './run-budget.js'
import {RunActivitySchema, RunTimingSchema, RunHistorySchema} from './run-explanation.js'
import {AgentUsageTotalsSchema} from './agent-usage-totals.js'
import {ContextHandoffSchema} from './context-handoff.js'

export const RunOverviewSchema = z.object({
  ownerSessionId: z.string().min(1),
  team:TeamSnapshotSchema.nullable().optional(),teamIssue:z.string().optional(),
  source: z.enum(['live', 'disk', 'unsupported']),
  budget: RunBudgetSchema.optional(), history: RunHistorySchema.optional(), observationIssue: z.string().optional(),
  runs: z.array(z.object({
    id: z.string(), kind: z.enum(['subagent', 'team', 'bot']), label: z.string(), address: z.array(z.string()),
    state: z.enum(['idle', 'queued', 'running', 'completed', 'failed', 'cancelled', 'interrupted']),
    taskAttempt:TaskAttemptBindingSchema.optional(),
    receipt:z.enum(['accepted','blocked','invalid']).optional(),
    inputVersions:z.number().int().nonnegative().optional(),outputVersions:z.number().int().nonnegative().optional(),
    contract:z.boolean().optional(),resultEpoch:z.number().int().nonnegative().optional(),
    taskReceipt:TaskReceiptSchema.optional(),trace:TaskTraceSummarySchema.optional(),observation:TaskObservationSchema.optional(),
    epoch: z.number().int().nonnegative(), updatedAt: z.number().finite(),
    phase: z.enum(['idle', 'queued', 'running', 'stopping', 'drained', 'unknown']),
    activity: RunActivitySchema.optional(), timing: RunTimingSchema.optional(), usageTotals: AgentUsageTotalsSchema.optional(),
    reason: z.string().optional(), handoffSha256: z.string().regex(/^[a-f0-9]{64}$/).nullable().optional(),
    handoff: ContextHandoffSchema.optional(), handoffIssue: z.string().optional(),
  }).strict()),
}).strict()
export type RunOverview = z.infer<typeof RunOverviewSchema>
