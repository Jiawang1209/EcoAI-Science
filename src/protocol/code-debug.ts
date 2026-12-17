import { z } from 'zod'

const owner = { sessionId: z.string().min(1), ticket: z.string().uuid() }
export const CodeDebugInput = z.discriminatedUnion('action', [
  z.object({
    ...owner, action: z.literal('start'), path: z.string().min(1).max(4096),
    version: z.string().regex(/^[a-f0-9]{64}$/), breakpoints: z.array(z.int().positive()).max(100),
  }).strict(),
  z.object({ ...owner, action: z.enum(['state', 'continue', 'next', 'stepIn', 'stepOut', 'stop']) }).strict(),
])
export const CodeDebugResult = z.object({
  state: z.enum(['starting', 'running', 'paused', 'finished', 'failed']),
  frames: z.array(z.object({ name: z.string().max(160), path: z.string().max(4096).optional(), current: z.boolean(), line: z.int().positive() }).strict()).max(12),
  locals: z.array(z.object({ name: z.string().max(160), value: z.string().max(240) }).strict()).max(50),
  output: z.string().max(6000),
}).strict()

export type CodeDebugInput = z.infer<typeof CodeDebugInput>
export type CodeDebugResult = z.infer<typeof CodeDebugResult>

export const codeDebugOperations = {
  debugCode: { request: CodeDebugInput, response: CodeDebugResult, mutating: true },
} as const
