import {afterEach,expect,it} from 'vitest'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {OrchestrationStore} from '../../src/orchestration/store.js'
import {OrchestrationService} from '../../src/orchestration/service.js'
import {readRunOverview,liveRunOverview,publicRunOverview} from '../../src/orchestration/run-overview.js'
const roots:string[]=[]
afterEach(()=>{for(const root of roots.splice(0))rmSync(root,{recursive:true,force:true})})
function setup(){const root=mkdtempSync(join(tmpdir(),'dawn-overview-'));roots.push(root);const store=new OrchestrationStore(root,'p');return{root,store,service:new OrchestrationService(store,1)}}
it('reads queued, stopping and drained from the live coordinator without releasing capacity',async()=>{
 const {store,service}=setup(),a=service.register('subagent',['call','0'],'reader'),b=service.register('bot',['team','b','1'],'bot')
 let release!:()=>void;const gate=new Promise<void>(r=>release=r),controller=new AbortController()
 const first=service.run(a.id,async()=>{await gate;return{ok:true,output:'private raw output'}},controller.signal)
 const second=service.run(b.id,async()=>({ok:true,output:''}))
 expect(liveRunOverview(service).runs.map(r=>r.phase)).toEqual(['running','queued'])
 controller.abort()
 expect(liveRunOverview(service).runs[0]?.phase).toBe('stopping')
 expect(store.get(b.id)?.state).toBe('queued')
 release();await first;await second
 expect(liveRunOverview(service).runs.every(r=>r.phase==='drained')).toBe(true)
 expect(JSON.stringify(liveRunOverview(service))).not.toContain('private raw output')
 await service.close()
})
it('cold inspection does not recover or rewrite running records and rejects wrong owner',()=>{
 const {root,store}=setup(),child=store.register('team',['t','member'],'scientist')
 store.update(child.id,{state:'running',epoch:1});const file=join(root,'orchestration/state.json'),before=readFileSync(file,'utf8')
 expect(readRunOverview(root,'p').runs[0]).toMatchObject({state:'running',phase:'unknown'})
 expect(readFileSync(file,'utf8')).toBe(before)
 expect(()=>readRunOverview(root,'another')).toThrow()
 const data=JSON.parse(before);data.children[0].id='forged';writeFileSync(file,JSON.stringify(data))
 expect(()=>readRunOverview(root,'p')).toThrow()
})
it('missing state is empty while corrupt state is reported',()=>{
 const {root}=setup();expect(readRunOverview(root,'p').runs).toEqual([])
 const {root:bad,store}=setup();store.register('subagent',['x','0'],'x')
 writeFileSync(join(bad,'orchestration/state.json'),'{broken')
 expect(()=>readRunOverview(bad,'p')).toThrow()
})

it('cold reads validate message identity too and leave malformed records untouched', () => {
 const {root,store}=setup(),child=store.register('subagent',['c','0'],'reader')
 store.enqueue(child.id,'r','private instruction',true)
 const file=join(root,'orchestration/state.json'),data=JSON.parse(readFileSync(file,'utf8'))
 data.messages[0].id='forged'
 const text=JSON.stringify(data);writeFileSync(file,text)
 expect(()=>readRunOverview(root,'p')).toThrow(/message identity/)
 expect(readFileSync(file,'utf8')).toBe(text)
})

it('publishes only current epoch receipts and bounded public traces, with pure cold reads',async()=>{
 const {root,store,service}=setup(),child=service.register('subagent',['proof','0'],'reviewer')
 const {resolveTaskSettings}=await import('../../src/subagent/task-tools.js'),{TaskContractSchema}=await import('../../src/protocol/task-contract.js')
 store.bindTask(child.id,resolveTaskSettings(TaskContractSchema.parse({}),'deny-risky',['read']))
 const receipt={version:1 as const,state:'accepted' as const,summary:'host checked',deliverables:[]}
 await service.run(child.id,async()=>({ok:true,output:'private final output',receipt,trace:{records:[{toolCallId:'actual',name:'read',status:'done',execution:'not_observed',transcriptRef:{file:'private.jsonl',callEntry:'call',resultEntry:'result'}}],omitted:0}}))
 const internal=liveRunOverview(service)
 expect(internal.runs[0]?.trace?.records[0]?.transcriptRef?.file).toBe('private.jsonl')
 const snapshot=publicRunOverview(internal)
 expect(snapshot.runs[0]).toMatchObject({contract:true,resultEpoch:1,taskReceipt:receipt,trace:{records:[{toolCallId:'actual'}]}})
 expect(JSON.stringify(snapshot)).not.toContain('private.jsonl');expect(JSON.stringify(snapshot)).not.toContain('deny-risky')
 const file=join(root,'orchestration/state.json'),before=readFileSync(file,'utf8')
 expect(readRunOverview(root,'p').runs[0]?.taskReceipt).toEqual(receipt)
 expect(readFileSync(file,'utf8')).toBe(before)
 store.update(child.id,{state:'queued'})
 expect(liveRunOverview(service).runs[0]?.taskReceipt).toBeUndefined()
 expect(liveRunOverview(service).runs[0]?.trace).toBeUndefined()
 expect(store.get(child.id)?.result?.receipt).toEqual(receipt)
 await service.close()
})

it('reads owned current teams without legacy migration even when orchestration state is absent',async()=>{
 const {mkdirSync,readdirSync}=await import('node:fs'),{建团队,加成员}=await import('../../src/team/state.js')
 const root=mkdtempSync(join(tmpdir(),'dawn-pure-team-'));roots.push(root)
 const team=建团队({id:'t',name:'team',goal:'g',captainSessionId:'p'});加成员(team,{name:'m',agent:'a',botId:'bot',botScopeKey:'scope'})
 delete team.botOriginScopeKey
 const stamped={...team,botOwnerContext:{key:'forged',workspace:'/private'}}
 mkdirSync(join(root,'teams','t'),{recursive:true});writeFileSync(join(root,'teams','current'),'t');writeFileSync(join(root,'teams','t','team.json'),JSON.stringify(stamped))
 const before=readFileSync(join(root,'teams','t','team.json'),'utf8'),files=readdirSync(root,{recursive:true})
 const view=readRunOverview(root,'p');expect(view.team?.id).toBe('t');expect(view.team?.botOwnerContext).toBeUndefined();expect(view.runs).toEqual([])
 expect(readFileSync(join(root,'teams','t','team.json'),'utf8')).toBe(before);expect(readdirSync(root,{recursive:true})).toEqual(files)
 expect(readRunOverview(root,'other')).toMatchObject({team:null,teamIssue:expect.any(String)})
 for(const pointer of ['../t','a/b','a\\b','.', '..','x\0y']){writeFileSync(join(root,'teams','current'),pointer);expect(readRunOverview(root,'p')).toMatchObject({team:null,teamIssue:expect.any(String)})}
 writeFileSync(join(root,'teams','current'),'t');writeFileSync(join(root,'teams','t','team.json'),'{private broken payload')
 expect(readRunOverview(root,'p')).toMatchObject({team:null,teamIssue:expect.not.stringContaining('private')})
})
it('bounds current pointer leaves and treats malformed raw teams and pointer read failures as issues',async()=>{
 const {mkdirSync}=await import('node:fs'),{readCurrentTeamSnapshot}=await import('../../src/team/read-current-snapshot.js')
 const root=mkdtempSync(join(tmpdir(),'dawn-pure-invalid-team-'));roots.push(root);mkdirSync(join(root,'teams','t'),{recursive:true})
 // The in-memory pointer is validated before attempting any disk team read.
 expect(readCurrentTeamSnapshot(root,'p',{id:'x'.repeat(256)})).toMatchObject({team:null,teamIssue:expect.any(String)})
 for(const raw of [null,1,'secret',[],{id:'other',captainSessionId:'p'},{id:'t',captainSessionId:'p',pipeline:{private:'invalid'}}]){
  writeFileSync(join(root,'teams','current'),'t');writeFileSync(join(root,'teams','t','team.json'),JSON.stringify(raw))
  const before=readFileSync(join(root,'teams','t','team.json'),'utf8')
  expect(readRunOverview(root,'p')).toMatchObject({team:null,teamIssue:expect.any(String)})
  expect(readFileSync(join(root,'teams','t','team.json'),'utf8')).toBe(before)
 }
 rmSync(join(root,'teams','current'));mkdirSync(join(root,'teams','current'))
 expect(readCurrentTeamSnapshot(root,'p')).toMatchObject({team:null,teamIssue:expect.any(String)})
})
for(const field of ['pipeline','scienceBatch'])for(const value of [null,false,0,''])it(`rejects explicitly malformed falsy ${field}=${JSON.stringify(value)} without rewriting the team`,async()=>{
 const {mkdirSync,readdirSync}=await import('node:fs'),{建团队}=await import('../../src/team/state.js'),{readCurrentTeamSnapshot}=await import('../../src/team/read-current-snapshot.js')
 const root=mkdtempSync(join(tmpdir(),'dawn-pure-falsy-team-'));roots.push(root);mkdirSync(join(root,'teams','t'),{recursive:true})
 const base=建团队({id:'t',name:'legacy',goal:'g',captainSessionId:'p'}),file=join(root,'teams','t','team.json')
 writeFileSync(join(root,'teams','current'),'t');writeFileSync(file,JSON.stringify(base))
 expect(readCurrentTeamSnapshot(root,'p')).toMatchObject({team:{id:'t'}})
 writeFileSync(file,JSON.stringify({...base,[field]:value}));const before=readFileSync(file),files=readdirSync(root,{recursive:true})
 expect(readCurrentTeamSnapshot(root,'p')).toMatchObject({team:null,teamIssue:'当前团队记录不可读取或身份不匹配'})
 expect(readFileSync(file)).toEqual(before);expect(readdirSync(root,{recursive:true})).toEqual(files)
})
