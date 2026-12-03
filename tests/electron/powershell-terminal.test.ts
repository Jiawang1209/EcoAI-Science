import headless from '@xterm/headless'
import {expect,it,vi} from 'vitest'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorkbench} from '../../src/electron/wiring.js'
import {memoryCredentials} from '../helpers/credentials.js'
import type {TerminalControl} from '../../src/terminal/control.js'
const engine=process.env.ECOAI_TEST_POWERSHELL
it.skipIf(!engine)('PowerShell automatic replies traverse the real backend without taking the engine lease',async()=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-powershell-backend-')),configPath=join(root,'providers.yaml')
 for(const [key,path] of Object.entries({XDG_CONFIG_HOME:'config',XDG_DATA_HOME:'data',XDG_CACHE_HOME:'cache',PSModuleAnalysisCachePath:'module-cache'}))vi.stubEnv(key,join(root,path))
 vi.stubEnv('POWERSHELL_TELEMETRY_OPTOUT','1')
 const args=['-NoLogo','-NoProfile','-NoExit','-Command',"Set-PSReadLineOption -HistorySaveStyle SaveNothing; function prompt { 'PS ' + (Get-Location).ProviderPath + '> ' }"]
 writeFileSync(configPath,`agents:\n  chat:\n    kind: native\n    provider: deepseek\n    model: deepseek-flash\n    capabilities: [chat]\n  shell:\n    kind: pty\n    command: ${JSON.stringify(engine)}\n    args: ${JSON.stringify(args)}\n    capabilities: [exec]\n`)
 let wb:ReturnType<typeof createWorkbench>|undefined
 const renderer=new headless.Terminal({cols:100,rows:30,allowProposedApi:true}),pending:Promise<unknown>[]=[],replyErrors:unknown[]=[]
 let closing=false,unsubscribe=()=>{},terminalId=''
 const call=async(op:any,input:any)=>{const response=await wb!.server.handle(op,input);expect(response.ok,JSON.stringify(response)).toBe(true);return(response as any).data}
 try{
  wb=createWorkbench({configPath,dbPath:join(root,'db.sqlite'),credentials:memoryCredentials({deepseek:'offline'}),scratchRoot:join(root,'scratch'),skillsDir:join(root,'skills'),agentsDir:join(root,'agents'),memoriesDir:join(root,'memories'),artifactStoreDir:join(root,'artifacts')})
  const owner=await call('createTask',{agentId:'chat',workspace:root}),terminal=await call('createTerminalSession',{agentId:'shell',projectId:owner.projectId,ownerSessionId:owner.sessionId});terminalId=terminal.sessionId
  const dimensions=await call('getTerminalControl',{terminalId});renderer.resize(dimensions.cols,dimensions.rows)
  renderer.onData(data=>{const request=wb!.server.handle('writeToSession',{sessionId:terminalId,as:'user',data}).then(result=>{if(!result.ok&&!closing)replyErrors.push(result.error)},error=>{if(!closing)replyErrors.push(String(error))});pending.push(request)})
  unsubscribe=wb.sessions.attach(terminalId,event=>{if(event.kind==='output')renderer.write(event.data)})
  await call('setTerminalControl',{terminalId,ownerSessionId:owner.sessionId,enabled:true,mode:'shell'})
  const control=(wb.nativeRuntime as any).opts.terminals as TerminalControl
  await vi.waitFor(async()=>{expect((await control.snapshot(owner.sessionId,terminalId)).text.trimEnd()).toMatch(/>$/)},{timeout:8000})
  const shared=await call('getTerminalControl',{terminalId});expect(wb.sessions.leases.current(terminalId)?.holder).toBe('engine')
  await control.execute(owner.sessionId,terminalId,"$sample=42; Write-Output 'BACKEND_PS_READY'",async()=>{})
  expect((await control.wait(owner.sessionId,terminalId,5000)).task).toMatchObject({state:'completed',exitCode:0})
  expect(await call('getTerminalControl',{terminalId})).toMatchObject({controlled:true,revision:shared.revision,pid:shared.pid})
  expect(wb.sessions.leases.current(terminalId)?.holder).toBe('engine');expect(replyErrors).toEqual([])
  await call('writeToSession',{sessionId:terminalId,as:'user',data:"Set-Content -NoNewline -Path human.txt -Value $sample\r"})
  await vi.waitFor(()=>expect(readFileSync(join(root,'human.txt'),'utf8')).toBe('42'))
  expect(await call('getTerminalControl',{terminalId})).toMatchObject({controlled:false,pid:shared.pid});expect(wb.sessions.leases.current(terminalId)?.holder).toBe('user')
 }finally{closing=true;unsubscribe();await wb?.closeAsync(3000);await Promise.allSettled(pending);renderer.dispose();vi.unstubAllEnvs();rmSync(root,{recursive:true,force:true})}
})
