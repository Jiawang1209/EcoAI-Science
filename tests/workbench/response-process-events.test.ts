import { expect, it } from 'vitest'
import { SessionTranscripts } from '../../src/workbench/events.js'

it('preserves ordered thinking fragments and the model that produced the reply', () => {
  let now=1000
  const h=new SessionTranscripts({terminalMaxChars:1000,now:()=>now});h.track('s','native')
  h.userTurn('s','check')
  h.ingest('s',{kind:'model',sessionId:'s',provider:'deepseek',model:'deepseek-flash'})
  h.ingest('s',{kind:'thinking',sessionId:'s',delta:'先检查。'})
  now=2000
  h.ingest('s',{kind:'tool_start',sessionId:'s',toolCallId:'tool1',toolName:'bash',input:{}})
  h.ingest('s',{kind:'tool_end',sessionId:'s',toolCallId:'tool1',toolName:'bash',isError:false,text:'ok',truncated:false,bytes:2})
  h.ingest('s',{kind:'turn_end',sessionId:'s'})
  now=3000
  h.ingest('s',{kind:'thinking',sessionId:'s',delta:'再整理'})
  h.ingest('s',{kind:'thinking',sessionId:'s',delta:'结果。'})
  now=5000
  h.ingest('s',{kind:'output',sessionId:'s',data:'完成'})
  h.ingest('s',{kind:'turn_end',sessionId:'s'})
  const turns=h.subscribe('s').items.filter(x=>x.type==='turn'&&x.who==='agent')
  expect(turns).toHaveLength(1)
  expect(turns[0]).toMatchObject({by:'deepseek',model:'deepseek-flash',thinkingMs:3000,thinkingActive:false,thinkingSegments:[{text:'先检查。'},{text:'再整理结果。',afterToolCallId:'tool1'}]})
  h.userTurn('s','next')
  h.ingest('s',{kind:'model',sessionId:'s',provider:'openai',model:'gpt-next'})
  h.ingest('s',{kind:'output',sessionId:'s',data:'新回答'})
  expect(h.subscribe('s').items.find(x=>x.id===turns[0]!.id)).toMatchObject({by:'deepseek',model:'deepseek-flash'})
})

it('seeds initial reply identity without inventing a model-switch notice',()=>{
  const h=new SessionTranscripts({terminalMaxChars:1000});h.track('seed','native')
  h.setModelIdentity('seed','deepseek','flash');h.userTurn('seed','hi')
  h.ingest('seed',{kind:'output',sessionId:'seed',data:'hello'})
  expect(h.subscribe('seed').items.find(x=>x.type==='turn'&&x.who==='agent')).toMatchObject({by:'deepseek',model:'flash'})
  expect(h.subscribe('seed').items.some(x=>x.type==='notice')).toBe(false)
})

for(const end of ['idle','exited'] as const)it(`settles missing tool receipts on actual ${end}, retaining completed receipts`,()=>{
 let now=1000
 const h=new SessionTranscripts({terminalMaxChars:1000,now:()=>now});h.track('s','cli');h.userTurn('s','inspect')
 h.ingest('s',{kind:'tool_start',sessionId:'s',toolCallId:'done',toolName:'read',input:{}})
 h.ingest('s',{kind:'tool_end',sessionId:'s',toolCallId:'done',toolName:'read',isError:false,text:'real receipt',truncated:false,bytes:12})
 h.ingest('s',{kind:'tool_start',sessionId:'s',toolCallId:'missing',toolName:'bash',input:{}})
 h.ingest('s',{kind:'notice',sessionId:'s',text:'CLI failed',failed:true});now=3000
 h.ingest('s',end==='idle'?{kind:'idle',sessionId:'s'}:{kind:'exited',sessionId:'s',exitCode:1})
 expect(h.subscribe('s').items.find(x=>x.type==='tool'&&x.id==='missing')).toMatchObject({status:'error',interrupted:true,endedAt:3000})
 expect(h.subscribe('s').items.find(x=>x.type==='tool'&&x.id==='done')).toMatchObject({status:'ok',result:'real receipt'})
 now=5000;h.ingest('s',{kind:'idle',sessionId:'s'})
 expect(h.subscribe('s').items.find(x=>x.type==='tool'&&x.id==='missing')).toMatchObject({endedAt:3000})
})
