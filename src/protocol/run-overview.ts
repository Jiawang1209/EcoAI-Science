/** Read-only projection of parent-owned execution facts. */
import {z} from 'zod'
import {ContextHandoffSchema} from './context-handoff.js'

export const RunOverviewSchema = z.object({
  ownerSessionId: z.string().min(1),
  source: z.enum(['live', 'disk', 'unsupported']),
  runs: z.array(z.object({
    id: z.string(), kind: z.enum(['subagent', 'team', 'bot']), label: z.string(), address: z.array(z.string()),
    state: z.enum(['idle', 'queued', 'running', 'completed', 'failed', 'cancelled', 'interrupted']),
    epoch: z.number().int().nonnegative(), updatedAt: z.number().finite(),
    phase: z.enum(['idle', 'queued', 'running', 'stopping', 'drained', 'unknown']),
    reason: z.string().optional(), handoffSha256: z.string().regex(/^[a-f0-9]{64}$/).nullable().optional(),
    handoff: ContextHandoffSchema.optional(), handoffIssue: z.string().optional(),
  }).strict()),
}).strict()
export type RunOverview = z.infer<typeof RunOverviewSchema>
