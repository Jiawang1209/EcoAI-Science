import {expect,it} from 'vitest'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {terminalCommand} from '../../src/terminal/commands.js'
// Explicit opt-in only: a missing engine is an untested platform, never a fake pass.
const engine=process.env.ECOAI_TEST_POWERSHELL
it.skipIf(!engine).each([
 {code:'$sample=41\n$sample+=1\nWrite-Output "value=$sample"\n# trailing comment',status:0,text:'value=42'},
 {code:"throw 'fixture terminating error'",status:1},
 {code:"Write-Error 'fixture nonterminating error'",status:1},
 {code:'Write-Output \"it’s fine\"',status:0,text:'it’s fine'},
 {code:'# user’s comment\nWrite-Output 1',status:0,text:'1'},
 {code:'Write-Output \"‘中文’ ‚‛ 😀\"',status:0,text:'‘中文’ ‚‛ 😀'},
 {code:"return 'fixture returned'",status:0,text:'fixture returned'},
 {code:'Write-Output )',status:1},
 {code:process.platform==='win32'?"& $env:ComSpec /c exit 7":"/bin/sh -c 'exit 7'",status:1},
])('emits an accurate receipt in a real PowerShell engine: $code',({code,status,text})=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-powershell-engine-'));mkdirSync(join(root,'config'))
 try{
  const input="$dawnExit='human-original'\n"+terminalCommand('shell',code,'fixture-token','powershell')+"\nWrite-Output ('preserved='+$dawnExit)\n"
  const result=spawnSync(engine!,['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(input,'utf16le').toString('base64')],{cwd:root,encoding:'utf8',timeout:15000,env:{...process.env,POWERSHELL_TELEMETRY_OPTOUT:'1',XDG_CONFIG_HOME:join(root,'config'),XDG_CACHE_HOME:join(root,'cache'),XDG_DATA_HOME:join(root,'data'),PSModuleAnalysisCachePath:join(root,'module-cache')}})
  expect(result.error).toBeUndefined();expect(result.signal).toBeNull()
  expect(result.stdout).toContain(`\x1b]7777;dawn;fixture-token;${status}\x07`)
  expect(result.stdout.match(/\x1b\]7777;dawn;fixture-token;[01]\x07/g)).toHaveLength(1)
  expect(result.stdout).toContain('preserved=human-original')
  if(text)expect(result.stdout).toContain(text)
 }finally{rmSync(root,{recursive:true,force:true})}
})
