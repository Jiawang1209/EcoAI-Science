import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {test,expect,在项目里开会话} from './fixtures.js'
import {建团队,加成员,写团队,团队目录} from '../src/team/state.js'
import {USAGE_FIELDS} from '../src/protocol/agent-usage-totals.js'
import type {RunOverview} from '../src/protocol/run-overview.js'

const hash=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex')
for(const kind of ['team','bot'] as const)test(`restored ${kind} reports unknown old usage through public desktop API and real restart`,async({dawn},info)=>{
 let page=dawn.page
 await 在项目里开会话(page)
 const owner=(await page.getByRole('tablist',{name:'同一处的会话'}).getByRole('tab',{selected:true}).getAttribute('data-session'))!
 const root=join(dawn.workspace,'.dawn/sessions',owner),input=join(dawn.workspace,'usage-input.txt')
 writeFileSync(input,'preserve historical usage fixture input\n');const inputHash=hash(input)
 const team=建团队({id:'restored-usage',name:'old usage coverage',goal:'software acceptance only',captainSessionId:owner})
 const old=加成员(team,{name:'old-reader',agent:'reader',...(kind==='bot'?{botId:'fixture-bot',botScopeKey:'fixture-scope'}:{})});old.turns=3
 加成员(team,{name:'fresh-reader',agent:'reader'})
 写团队(团队目录(root,team.id),team);mkdirSync(join(root,'teams'),{recursive:true});writeFileSync(join(root,'teams/current'),team.id)
 const file=join(团队目录(root,team.id),'team.json'),teamHash=hash(file),requests=dawn.requests.length
 const get=async()=>{
  const sub=await page.evaluate(sessionId=>window.dawn!.invoke('subscribeSession',{sessionId}),owner);expect(sub.ok).toBe(true)
  const response=await page.evaluate(sessionId=>window.dawn!.invoke('getRunOverview',{sessionId}),owner);expect(response.ok).toBe(true)
  return response.data as RunOverview
 }
 page=await dawn.重开()
 const first=await get(),oldRun=first.runs.find(r=>r.address[1]==='old-reader')!,fresh=first.runs.find(r=>r.address[1]==='fresh-reader')!
 const record:Record<string,unknown>={conditions:'real isolated Electron/Native/Pi, persisted legacy metadata, public subscribe/getRunOverview, no child or model execution',kind,owner,first,inputPreserved:hash(input)===inputHash,teamPreserved:hash(file)===teamHash,newRequests:dawn.requests.length-requests}
 const save=()=>writeFileSync(info.outputPath('restored-usage.json'),JSON.stringify(record,null,2))
 save();await page.screenshot({path:info.outputPath('restored-usage.png')})
 expect(first.source).toBe('live');expect(oldRun.kind).toBe(kind);expect(oldRun.epoch).toBe(0)
 expect(oldRun.usageTotals).toEqual({source:'host-epoch-deltas',coverageVersion:2,legacyHistory:true,settledEpochs:0,unknownEpochs:0,partial:[...USAGE_FIELDS]})
 expect(fresh.usageTotals).toEqual({source:'host-epoch-deltas',coverageVersion:2,settledEpochs:0,unknownEpochs:0,partial:[]})
 expect(record.inputPreserved).toBe(true);expect(record.teamPreserved).toBe(true);expect(record.newRequests).toBe(0)
 const ledger=join(root,'orchestration/state.json'),before=JSON.parse(readFileSync(ledger,'utf8'))
 page=await dawn.重开();const second=await get(),after=JSON.parse(readFileSync(ledger,'utf8'))
 expect(second.source).toBe('live');expect(second.runs.map(r=>({id:r.id,usage:r.usageTotals}))).toEqual(first.runs.map(r=>({id:r.id,usage:r.usageTotals})))
 expect(after.budget).toEqual(before.budget);expect(after.children).toHaveLength(2)
 expect(hash(input)).toBe(inputHash);expect(hash(file)).toBe(teamHash);expect(dawn.requests.length-requests).toBe(0)
 Object.assign(record,{second,persistedAfter:after.children.map((r:{id:string;usageTotals:unknown})=>({id:r.id,usageTotals:r.usageTotals})),budgetPreserved:true,inputPreservedAfterRestart:true,teamPreservedAfterRestart:true,newRequestsAfterRestart:0});save()
 await page.screenshot({path:info.outputPath('restored-usage-restarted.png')})
})
