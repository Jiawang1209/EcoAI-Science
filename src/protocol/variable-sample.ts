import { z } from 'zod'

export const VARIABLE_SAMPLE_ROWS = 200
export const VARIABLE_SAMPLE_COLUMNS = 20
export const VARIABLE_SAMPLE_MAX_OFFSET = 2_000_000_000

const offset = z.int().min(0).max(VARIABLE_SAMPLE_MAX_OFFSET)
const label = z.string().max(200)
export const VariableSampleRequestSchema = z.object({
  sessionId: z.string().min(1),
  language: z.enum(['python', 'R']).optional(),
  kernelInstanceId: z.string().min(1).optional(),
  name: z.string().min(1).max(256).refine(name => !name.includes('\0')),
  rowOffset: offset,
  columnOffset: offset,
}).strict()

export const VariableSampleSchema = z.object({
  total: z.int().nonnegative(),
  width: z.int().nonnegative(),
  columns: z.array(label).max(VARIABLE_SAMPLE_COLUMNS),
  types: z.array(label).max(VARIABLE_SAMPLE_COLUMNS),
  rows: z.array(z.array(z.string().max(240).nullable()).max(VARIABLE_SAMPLE_COLUMNS)).max(VARIABLE_SAMPLE_ROWS),
}).strict().refine(sample =>
  sample.columns.length <= sample.width && sample.rows.length <= sample.total &&
  sample.types.length === sample.columns.length && sample.rows.every(row => row.length === sample.columns.length),
)

export type VariableSample = z.infer<typeof VariableSampleSchema>
export type VariableSampleRequest = Omit<z.infer<typeof VariableSampleRequestSchema>, 'sessionId'>
