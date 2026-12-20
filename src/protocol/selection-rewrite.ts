import { z } from 'zod'

export const SELECTION_CONTEXT_LENGTH = 4_000
export const SELECTION_REWRITE_LENGTH = 48_000
export const SELECTION_INSTRUCTION_LENGTH = 2_000
export const SELECTION_PROGRESS_LENGTH = 4_000

const rewriteKey = z.object({ sessionId: z.string().min(1), requestId: z.string().uuid() }).strict()
export const SelectionRewriteRequest = rewriteKey.extend({
  explain: z.literal(true).optional(),
  language: z.enum(['python', 'R']),
  instruction: z.string().trim().min(1).max(SELECTION_INSTRUCTION_LENGTH),
  selected: z.string().max(SELECTION_REWRITE_LENGTH).refine(code => !!code.trim()),
  prefix: z.string().max(SELECTION_CONTEXT_LENGTH),
  suffix: z.string().max(SELECTION_CONTEXT_LENGTH),
  related: z.array(z.string().max(300)).max(6),
  clipped: z.boolean(),
}).strict()
const selectionProgressRequest = rewriteKey.extend({ stop: z.boolean().optional() }).strict()

export type SelectionRewriteRequest = z.infer<typeof SelectionRewriteRequest>
export type SelectionProgressRequest = z.infer<typeof selectionProgressRequest>

export const selectionRewriteOperations = {
  suggestSelectionRewrite: {
    request: SelectionRewriteRequest,
    response: z.object({ text: z.string().max(SELECTION_REWRITE_LENGTH) }).strict(),
    mutating: false,
    sideEffects: true,
  },
  selectionRewriteProgress: {
    request: selectionProgressRequest,
    response: z.object({ text: z.string().max(SELECTION_PROGRESS_LENGTH) }).strict(),
    mutating: false,
    sideEffects: true,
  },
} as const
