import headless from '@xterm/headless'
import {expect,it,vi} from 'vitest'
import {mkdtempSync,readFileSync,rmSync,realpathSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {PtyRuntime} from '../../src/runtime/pty.js'
import {TerminalControl} from '../../src/terminal/control.js'
const engine=process.env.ECOAI_TEST_POWERSHELL
it.skipIf(!engine)('keeps a real PowerShell PTY location, variables and PID across handoff, return and parse failure',async()=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-powershell-pty-')),control=new TerminalControl()
 let raw=''
 const renderer=new headless.Terminal({cols:100,rows:30,allowProposedApi:true})
 const runtime=new PtyRuntime({command:engine!,args:['-NoLogo','-NoProfile','-NoExit','-Command',"Set-PSReadLineOption -HistorySaveStyle SaveNothing; function prompt { 'PS ' + (Get-Location).ProviderPath + '> ' }"],terminalControl:control,environment:async()=>({POWERSHELL_TELEMETRY_OPTOUT:'1',XDG_CONFIG_HOME:join(root,'config'),XDG_DATA_HOME:join(root,'data'),XDG_CACHE_HOME:join(root,'cache'),PSModuleAnalysisCachePath:join(root,'module-cache')})})
 renderer.onData(data=>runtime.write('ps',data))
 runtime.attach('ps',event=>{if(event.kind==='output'){raw+=event.data;renderer.write(event.data)}})
 const ready=async(line?:string)=>{
  control.grant('owner','ps','shell')
  await vi.waitFor(async()=>{
   const snapshot=await control.snapshot('owner','ps')
   expect(snapshot.text.trimEnd()).toMatch(/>$/)
   // PSReadLine can leave blank cells after the marker when a long prompt wraps.
   if(line)expect(snapshot.text.split('\n').map(row=>row.replace(/ +$/,''))).toContain(line)
  },{timeout:8000})
 }
 try{
  await runtime.start({sessionId:'ps',workspace:root,sessionDir:join(root,'session')});await ready()
  const pid=control.state('ps').pid;control.reclaim('ps')
  runtime.write('ps',"$sample=41; New-Item -ItemType Directory -Path 'nested data' | Out-Null; Set-Location 'nested data'; Write-Output 'HUMAN_PS_READY'\r")
  await ready('HUMAN_PS_READY');expect(await control.currentDirectory('ps')).toBe(realpathSync(join(root,'nested data')));await ready()
  control.grant('owner','ps','shell')
  await control.execute('owner','ps','$sample+=1; Set-Content -NoNewline -Path ../proof.txt -Value "$sample|$PID"',async()=>{})
  expect((await control.wait('owner','ps',5000)).task).toMatchObject({state:'completed',exitCode:0})
  expect(readFileSync(join(root,'proof.txt'),'utf8')).toBe(`42|${pid}`)
  await ready();await control.execute('owner','ps',"return 'RETURN_PS_READY'",async()=>{})
  expect((await control.wait('owner','ps',5000)).task).toMatchObject({state:'completed',exitCode:0});await ready('RETURN_PS_READY')
  await control.execute('owner','ps','Write-Output )',async()=>{})
  expect((await control.wait('owner','ps',5000)).task).toMatchObject({state:'completed',exitCode:1});await ready()
  control.reclaim('ps');runtime.write('ps',"Set-Content -NoNewline -Path ../human.txt -Value $sample; Write-Output 'MANUAL_PS_READY'\r")
  await ready('MANUAL_PS_READY');expect(readFileSync(join(root,'human.txt'),'utf8')).toBe('42');expect(control.state('ps').pid).toBe(pid)
 }catch(error){console.error('PowerShell PTY probe',JSON.stringify({raw:raw.slice(-1600),snapshot:await control.snapshot('owner','ps').catch(()=>undefined)}));throw error}finally{await runtime.stop('ps');control.dispose();renderer.dispose();rmSync(root,{recursive:true,force:true})}
})
