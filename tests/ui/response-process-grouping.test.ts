import { expect, it } from 'vitest'
import { responseProcesses } from '../../src/ui/response-process.js'
import type { TranscriptItem } from '../../src/protocol/events.js'

const user: TranscriptItem = {type:'turn',id:'u',who:'user',text:'check',final:true}
const tool: TranscriptItem = {type:'tool',id:'t',name:'bash',input:{},status:'ok',startedAt:100,endedAt:500}
const answer: TranscriptItem = {type:'turn',id:'a',who:'agent',text:'answer',final:true,thinking:'beforeafter',thinkingMs:900,thinkingActive:false,thinkingSegments:[{text:'before'},{text:'after',afterToolCallId:'t'}]}

it('retains cumulative duration evidence while counting only actual tools as steps',()=>{
  expect(responseProcesses([user,tool,answer])[0]).toMatchObject({steps:1,durationMs:1300})
  expect(responseProcesses([user,{...tool,endedAt:undefined},answer])[0]?.durationMs).toBeUndefined()
  expect(responseProcesses([user,tool,{...answer,thinkingMs:undefined}])[0]?.durationMs).toBeUndefined()
})
it('keeps ordered fragments around actual tools and never invents an anchor in trimmed history',()=>{
  const process=responseProcesses([user,tool,answer])[0]!
  expect(process.entries.map(x=>x.kind==='tool'?x.item.id:x.text)).toEqual(['before','t','after'])
  const missing={...answer,thinkingSegments:[{text:'missing',afterToolCallId:'gone'}]}
  expect(responseProcesses([user,tool,missing])[0]!.entries.map(x=>x.kind)).toEqual(['tool','thought'])
})
it('keeps partial answers and non-process results out of the fold and retains stable user keys',()=>{
  const partial={...answer,id:'partial',final:false,text:'partial answer'}
  const process=responseProcesses([user,partial,tool,answer])[0]!
  expect(process.turnId).toBe('u')
  expect(process.itemIds).toEqual(['t'])
  expect(process.agentTurnIds).toEqual(['partial','a'])
  expect(process.complete).toBe(true)
})

it('does not count an intentionally interrupted tool as a failed execution',()=>{
  const stopped={...tool,status:'error' as const,interrupted:true as const}
  expect(responseProcesses([user,stopped,answer])[0]).toMatchObject({steps:1,failed:0})
  expect(responseProcesses([user,{...stopped,interrupted:undefined},answer])[0]).toMatchObject({steps:1,failed:1})
})
