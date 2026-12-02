import {expect,it} from 'vitest'
import {AgentUsageTotalsSchema,USAGE_FIELDS} from '../../src/protocol/agent-usage-totals.js'
import {initialUsageTotals,settleUsageTotals} from '../../src/orchestration/agent-usage-totals.js'
const legacy={source:'host-epoch-deltas',input:10,output:4,cacheRead:2,partial:[],settledEpochs:2,unknownEpochs:0,lastSettledEpoch:2}
it('migrates legacy coverage without inventing a cache-write zero or changing its input',()=>{
 const before=JSON.stringify(legacy),value=AgentUsageTotalsSchema.parse(legacy)
 expect(value).toEqual({...legacy,coverageVersion:2,partial:['cacheWrite'],unknownEpochs:2})
 expect(value).not.toHaveProperty('cacheWrite');expect(JSON.stringify(legacy)).toBe(before)
 expect(AgentUsageTotalsSchema.parse(value)).toEqual(value)
})
it('distinguishes fresh empty from legacy untracked history',()=>{
 const empty={source:'host-epoch-deltas',settledEpochs:0,unknownEpochs:0,partial:[]}
 expect(AgentUsageTotalsSchema.parse(empty)).toEqual({...empty,coverageVersion:2})
 expect(AgentUsageTotalsSchema.parse({...empty,partial:['input','output','cacheRead'],legacyHistory:true})).toEqual({...empty,coverageVersion:2,partial:['input','output','cacheRead','cacheWrite'],legacyHistory:true})
 expect(initialUsageTotals()).toEqual({...empty,coverageVersion:2})
})
it('accumulates the fourth delta while retaining unknown earlier coverage',()=>{
 const previous=AgentUsageTotalsSchema.parse(legacy)
 const value=settleUsageTotals(previous,3,{elapsedMs:1,submissionAttempts:0,invalidSubmissions:0,usage:{input:2,output:1,cacheRead:0,cacheWrite:7}})
 expect(value).toEqual({...legacy,coverageVersion:2,input:12,output:5,cacheWrite:7,partial:['cacheWrite'],settledEpochs:3,unknownEpochs:2,lastSettledEpoch:3})
 expect(USAGE_FIELDS).toEqual(['input','output','cacheRead','cacheWrite'])
})
it('keeps absent and partial cache-write unknown, but an observed zero known',()=>{
 const observation={elapsedMs:1,submissionAttempts:0,invalidSubmissions:0}
 const unknown=settleUsageTotals(initialUsageTotals(),1,{...observation,usage:{input:2,output:1,cacheRead:0}})
 expect(unknown).toMatchObject({partial:['cacheWrite'],unknownEpochs:1});expect(unknown).not.toHaveProperty('cacheWrite')
 const partial=settleUsageTotals(initialUsageTotals(),1,{...observation,usage:{input:2,output:1,cacheRead:0,cacheWrite:0,partial:['cacheWrite']}})
 expect(partial).not.toHaveProperty('cacheWrite')
 expect(settleUsageTotals(initialUsageTotals(),1,{...observation,usage:{input:2,output:1,cacheRead:0,cacheWrite:0}})).toMatchObject({cacheWrite:0,partial:[],unknownEpochs:0})
})
it('rejects malformed, ambiguous and future coverage versions',()=>{
 for(const raw of [{...legacy,coverageVersion:3},{...legacy,cacheWrite:0},{...legacy,coverageVersion:2},{...legacy,coverageVersion:2,partial:['cacheWrite'],unknownEpochs:0},{...legacy,coverageVersion:2,cacheWrite:-1}])expect(AgentUsageTotalsSchema.safeParse(raw).success).toBe(false)
})
