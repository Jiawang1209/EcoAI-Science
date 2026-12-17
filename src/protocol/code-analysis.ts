import { z } from 'zod'

export const CodeAnalysisInput = z.object({
  sessionId: z.string().min(1),
  language: z.enum(['python', 'R']),
  languageServer: z.boolean().optional(),
  path: z.string().min(1).max(4096).optional(),
  text: z.string().max(300_000),
  line: z.int().positive(),
  column: z.int().nonnegative(),
}).strict()

const analysisPoint = z.object({
  // Omitted for the current editor draft. Other paths are workspace-relative.
  path: z.string().min(1).max(4096).optional(),
  line: z.int().positive(),
  column: z.int().nonnegative(),
  label: z.string().max(500),
}).strict()

export const CodeAnalysisResult = z.object({
  engine: z.string().min(1).max(100),
  signature: z.string().max(512),
  documentation: z.string().max(1500),
  completions: z.array(z.string().min(1).max(128)).max(100),
  diagnosticsReported: z.boolean().optional(),
  issues: z.array(analysisPoint).max(100),
  definitions: z.array(analysisPoint).max(100),
  references: z.array(analysisPoint).max(200),
}).strict()

export type CodeAnalysisInput = z.infer<typeof CodeAnalysisInput>
export type CodeAnalysisResult = z.infer<typeof CodeAnalysisResult>
export type CodeAnalysisPoint = z.infer<typeof analysisPoint>

export const codeAnalysisOperations = {
  analyzeCode: { request: CodeAnalysisInput, response: CodeAnalysisResult, mutating: false, sideEffects: true },
} as const
