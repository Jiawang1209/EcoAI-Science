import {z} from 'zod'
const hash=z.string().regex(/^[a-f0-9]{64}$/)
export const ScienceEnvironmentSchema=z.object({state:z.enum(['known','unknown']),language:z.enum(['python','r']),fingerprint:hash.optional(),executable:z.string().min(1).max(4000).optional(),reason:z.string().max(1000).optional()}).strict().superRefine((v,c)=>{if(v.state==='known'&&(!v.fingerprint||!v.executable))c.addIssue({code:'custom',message:'环境指纹缺失'})})
export type ScienceEnvironment=z.infer<typeof ScienceEnvironmentSchema>
