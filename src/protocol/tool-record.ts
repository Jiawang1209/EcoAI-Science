import {z} from 'zod'

/** Internal Pi record coordinates; never an arbitrary filesystem path. */
export const ToolRecordRefSchema=z.object({
 file:z.string().max(240).regex(/^[\w.-]+\.jsonl$/),
 callEntry:z.string().min(1).max(128),
 resultEntry:z.string().min(1).max(128),
 payloadSha256:z.string().regex(/^[a-f0-9]{64}$/).optional(),
 evidenceTagSha256:z.string().regex(/^[a-f0-9]{64}$/).optional(),
}).strict()
export type ToolRecordRef=z.infer<typeof ToolRecordRefSchema>

