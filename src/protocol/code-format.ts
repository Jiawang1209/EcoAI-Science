import { z } from 'zod'

export const SCRIPT_FORMAT_MAX_LENGTH = 300_000
export const ScriptFormatInput = z.object({
  sessionId: z.string().min(1),
  language: z.enum(['python', 'R']),
  text: z.string().max(SCRIPT_FORMAT_MAX_LENGTH),
}).strict()
export const ScriptFormatResult = z.object({
  formatter: z.enum(['Ruff', 'styler']),
  text: z.string().max(SCRIPT_FORMAT_MAX_LENGTH),
}).strict()

export type ScriptFormatInput = z.infer<typeof ScriptFormatInput>
export type ScriptFormatResult = z.infer<typeof ScriptFormatResult>

export const scriptFormatOperations = {
  previewScriptFormat: { request: ScriptFormatInput, response: ScriptFormatResult, mutating: false, sideEffects: true },
} as const
