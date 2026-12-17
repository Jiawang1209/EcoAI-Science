import { z } from 'zod'

export const KernelVariableContextSchema = z.object({
  instance: z.string().min(1).max(100),
  revision: z.int().nonnegative(),
}).strict()

export type KernelVariableContext = z.infer<typeof KernelVariableContextSchema>

export const KernelObjectCandidatesSchema = z.enum(['members', 'exports', 'names', 'inventory'])
export type KernelObjectCandidates = z.infer<typeof KernelObjectCandidatesSchema>
