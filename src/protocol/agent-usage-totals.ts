/** Settled host epoch deltas; coverage versions never infer missing provider receipts. */
import {z} from 'zod'
const LEGACY_FIELDS=['input','output','cacheRead'] as const
export const USAGE_FIELDS=[...LEGACY_FIELDS,'cacheWrite'] as const
const count=z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)
const legacyShape={
 source:z.literal('host-epoch-deltas'),input:count.optional(),output:count.optional(),cacheRead:count.optional(),
 partial:z.array(z.enum(LEGACY_FIELDS)).max(3),settledEpochs:count,unknownEpochs:count,
 lastSettledEpoch:count.positive().optional(),legacyHistory:z.literal(true).optional(),
}
type Coverage={input?:number|undefined;output?:number|undefined;cacheRead?:number|undefined;cacheWrite?:number|undefined;partial:string[];settledEpochs:number;unknownEpochs:number;lastSettledEpoch?:number|undefined;legacyHistory?:true|undefined}
function validate(value:Coverage,fields:readonly (typeof USAGE_FIELDS[number])[],ctx:z.RefinementCtx){
 const invalid=value.unknownEpochs>value.settledEpochs||new Set(value.partial).size!==value.partial.length
  ||(value.settledEpochs===0)!==(value.lastSettledEpoch===undefined)
  ||value.lastSettledEpoch!==undefined&&value.lastSettledEpoch<value.settledEpochs
  ||value.settledEpochs===0&&fields.some(field=>value[field]!==undefined)
  ||value.settledEpochs>0&&fields.some(field=>value[field]===undefined&&!value.partial.includes(field))
  ||(value.unknownEpochs>0||value.legacyHistory)&&value.partial.length===0
  ||value.partial.length>0&&value.unknownEpochs===0&&!value.legacyHistory
  ||value.legacyHistory&&fields.some(field=>!value.partial.includes(field))
 if(invalid)ctx.addIssue({code:'custom',message:'Inconsistent settled usage coverage'})
}
const current=z.object({...legacyShape,coverageVersion:z.literal(2),cacheWrite:count.optional(),partial:z.array(z.enum(USAGE_FIELDS)).max(4)}).strict().superRefine((value,ctx)=>validate(value,USAGE_FIELDS,ctx))
const legacy=z.object(legacyShape).strict().superRefine((value,ctx)=>validate(value,LEGACY_FIELDS,ctx)).transform(value=>({
 ...value,coverageVersion:2 as const,
 partial:USAGE_FIELDS.filter(field=>field==='cacheWrite'?value.settledEpochs>0||!!value.legacyHistory:value.partial.includes(field)),
 // No previous epoch recorded the fourth field, even when the other three were complete.
 unknownEpochs:value.settledEpochs,
}))
export const AgentUsageTotalsSchema=z.union([current,legacy]).pipe(current)
export type AgentUsageTotals=z.infer<typeof AgentUsageTotalsSchema>
