import { z } from 'zod'

export const INLINE_PREFIX_LENGTH = 4_000
export const INLINE_SUFFIX_LENGTH = 1_200
export const INLINE_SUGGESTION_LENGTH = 500

const inlineRequestKey = z.object({
  sessionId: z.string().min(1),
  requestId: z.string().uuid(),
}).strict()
export const InlineCodeRequest = inlineRequestKey.extend({
  language: z.enum(['python', 'R']),
  prefix: z.string().max(INLINE_PREFIX_LENGTH),
  suffix: z.string().max(INLINE_SUFFIX_LENGTH),
}).strict()

export type InlineCodeRequest = z.infer<typeof InlineCodeRequest>
export type InlineCodeRequestKey = z.infer<typeof inlineRequestKey>

export const inlineCodeOperations = {
  suggestInlineCode: {
    request: InlineCodeRequest,
    response: z.object({ text: z.string().max(INLINE_SUGGESTION_LENGTH) }).strict(),
    mutating: false,
    sideEffects: true,
  },
  cancelInlineCodeSuggestion: {
    request: inlineRequestKey,
    response: z.object({ ok: z.literal(true) }).strict(),
    mutating: false,
    sideEffects: true,
  },
} as const
