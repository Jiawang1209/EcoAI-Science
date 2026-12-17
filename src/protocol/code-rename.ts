import { z } from 'zod'

const version = z.string().regex(/^[a-f0-9]{64}$/)
const source = z.string().max(300_000)
export const CodeRenameInput = z.object({
  sessionId: z.string().min(1),
  path: z.string().min(1).max(4096),
  version,
  text: source,
  line: z.int().positive(),
  column: z.int().nonnegative(),
  name: z.string().max(128).regex(/^\p{ID_Start}\p{ID_Continue}*$|^_\p{ID_Continue}*$/u),
}).strict()
export const CodeRenameChange = z.object({
  path: z.string().min(1).max(4096),
  version,
  before: source,
  after: source,
}).strict()
export const CodeRenameResult = z.object({ changes: z.array(CodeRenameChange).max(10) }).strict()

export type CodeRenameInput = z.infer<typeof CodeRenameInput>
export type CodeRenameResult = z.infer<typeof CodeRenameResult>
export type CodeRenameChange = z.infer<typeof CodeRenameChange>

export const codeRenameOperations = {
  previewCodeRename: { request: CodeRenameInput, response: CodeRenameResult, mutating: false, sideEffects: true },
} as const
