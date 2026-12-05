import {beforeEach,expect,it,vi} from 'vitest'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createEvaluationHostLease} from '../../scripts/evaluation-scope.js'
const fake=vi.hoisted(()=>({app:{setPath:vi.fn(),setName:vi.fn(),whenReady:vi.fn(async()=>{}),exit:vi.fn(),on:vi.fn(),off:vi.fn()},run:vi.fn(),close:vi.fn(async()=>{}),preventDefault:vi.fn()}))
vi.mock('electron',()=>({app:fake.app,safeStorage:{}}))
vi.mock('../../src/config/loader.js',()=>({loadRegistry:()=>({agents:{},providers:{deepseek:{baseUrl:'https://owned-fixture.invalid'}}})}))
vi.mock('../../src/electron/credentials.js',()=>({CredentialStore:class{},defaultCredentialFile:(dir:string)=>join(dir,'credentials.json'),readOnlyCredentials:()=>({warm:()=>true,get:()=> 'owned-synthetic-key'})}))
vi.mock('../../scripts/evaluation-request-gate.js',()=>({startEvaluationGate:async()=>({url:'http://127.0.0.1:1',token:'owned-gate-token',stats:()=>({forwarded:1,limit:30}),close:fake.close})}))
vi.mock('../../scripts/evaluate-research.js',()=>({runResearchEvaluation:fake.run}))
beforeEach(()=>{vi.resetModules();vi.clearAllMocks();fake.close.mockImplementation(async()=>{})})

it.each(['SIGINT','SIGTERM','native-quit','drain-cancel','none'] as const)('uses a nonzero host exit after inference cancellation (%s), retaining reports and draining its gate',async signal=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-host-cancellation-')),profile=join(root,'profile'),out=join(root,'reports');mkdirSync(profile);const sentinel='owned profile remains read only\n';writeFileSync(join(profile,'sentinel'),sentinel)
 const argv=process.argv,exitCode=process.exitCode,previous={ECOAI_EVALUATION_HOST_ROOT:process.env.ECOAI_EVALUATION_HOST_ROOT,ECOAI_EVALUATION_HOST_TOKEN:process.env.ECOAI_EVALUATION_HOST_TOKEN};Object.assign(process.env,createEvaluationHostLease(root));process.argv=['node','fixture-host',out,profile,'deepseek','deepseek-flash','automatic-plan','30'];const log=vi.spyOn(console,'log').mockImplementation(()=>{}),error=vi.spyOn(console,'error').mockImplementation(()=>{})
 fake.run.mockImplementation(async(_out,route)=>{
  const complete=signal==='none'||signal==='drain-cancel'
  mkdirSync(out,{recursive:true});writeFileSync(join(out,'research.json'),JSON.stringify({terminal:complete?'accepted':'cancelled'}));writeFileSync(join(out,'research.md'),'owned retained report\n')
  if(signal==='native-quit'){
   const handler=fake.app.on.mock.calls.find(([name])=>name==='before-quit')?.[1]
   if(handler){handler({preventDefault:fake.preventDefault});expect(route.signal.aborted).toBe(true)}
  }else if(signal!=='none'&&signal!=='drain-cancel'){process.emit(signal,signal);expect(route.signal.aborted).toBe(true)}
  return{completePairs:complete?1:0,incompletePairs:complete?0:1,rows:[]}
 })
 if(signal==='drain-cancel')fake.close.mockImplementation(async()=>{process.emit('SIGINT','SIGINT')})
 try{
  await import('../../scripts/evaluate-current-api.js')
  await expect.poll(()=>fake.app.exit.mock.calls.length).toBe(1)
  expect(fake.run).toHaveBeenCalledOnce();expect(fake.close).toHaveBeenCalledOnce()
  expect(fake.app.exit).toHaveBeenCalledWith(signal==='none'?0:1)
  if(signal==='native-quit')expect(fake.preventDefault).toHaveBeenCalledOnce()
  if(fake.app.on.mock.calls.some(([name])=>name==='before-quit'))expect(fake.app.off).toHaveBeenCalledWith('before-quit',expect.any(Function))
  expect(log.mock.calls.some(([text])=>String(text).includes('"forwarded"'))).toBe(signal==='none')
  expect(existsSync(join(out,'research.json'))).toBe(true);expect(existsSync(join(out,'research.md'))).toBe(true);expect(existsSync(join(out,'request-gate.json'))).toBe(true)
  expect(readFileSync(join(profile,'sentinel'),'utf8')).toBe(sentinel);expect(existsSync(root)).toBe(true)
 }finally{
  process.argv=argv;process.exitCode=exitCode;log.mockRestore();error.mockRestore()
  for(const [key,value]of Object.entries(previous))if(value===undefined)delete process.env[key];else process.env[key]=value
  rmSync(root,{recursive:true,force:true})
 }
})
