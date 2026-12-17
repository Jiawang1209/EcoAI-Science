import { z } from 'zod'

export const PROJECT_REWRITE_FILES = 64
export const PROJECT_REWRITE_INPUT_LENGTH = 150_000
export const PROJECT_REWRITE_OUTPUT_LENGTH = 240_000
export const PROJECT_REWRITE_INSTRUCTION_LENGTH = 2_000

const jobKey = z.object({ sessionId: z.string().min(1), requestId: z.string().uuid() }).strict()
const script = z.object({
  id: z.number().int().min(0).max(PROJECT_REWRITE_FILES - 1),
  name: z.string().min(1).max(300),
  language: z.string().min(1).max(40),
  text: z.string().max(PROJECT_REWRITE_INPUT_LENGTH),
}).strict()

export const ProjectRewriteRequest = jobKey.extend({
  instruction: z.string().trim().min(1).max(PROJECT_REWRITE_INSTRUCTION_LENGTH),
  files: z.array(script).min(1).max(PROJECT_REWRITE_FILES).refine(files =>
    files.every((file, index) => file.id === index) &&
    files.reduce((length, file) => length + file.text.length, 0) <= PROJECT_REWRITE_INPUT_LENGTH),
}).strict()
const projectProgress = jobKey.extend({ stop: z.boolean().optional() }).strict()

export type ProjectRewriteRequest = z.infer<typeof ProjectRewriteRequest>
export type ProjectRewriteProgress = z.infer<typeof projectProgress>

export const projectRewriteOperations = {
  suggestProjectRewrite: {
    request: ProjectRewriteRequest,
    response: z.object({ text: z.string().max(PROJECT_REWRITE_OUTPUT_LENGTH) }).strict(),
    mutating: false,
    sideEffects: true,
  },
  projectRewriteProgress: {
    request: projectProgress,
    response: z.object({ text: z.string().max(4_000) }).strict(),
    mutating: false,
    sideEffects: true,
  },
} as const
