import {expect,it,vi} from 'vitest'
import {TerminalControl} from '../../src/terminal/control.js'
import {readyPrompt} from '../../src/terminal/commands.js'
function fixture(command:string,process?:()=>string){
 const control=new TerminalControl(),write=vi.fn()
 control.register({id:'ps',pid:42,cwd:'C:\\original',command,cols:160,rows:30,write,resize:()=>{},...(process?{process}:{})})
 control.output('ps','PS C:\\数据 folder> ')
 return{control,write}
}
it.each(['PS C:\\work> ','PS /tmp/work> ','PS C:\\数据 folder> '])('recognizes the PowerShell ready prompt %s',prompt=>{
 expect(readyPrompt('shell',prompt,false)).toBe(true)
 expect(readyPrompt('shell',prompt,true)).toBe(false)
})
it.each(['>> ','PS C:\\work> Get-ChildItem','> '])('rejects incomplete PowerShell input %s',prompt=>expect(readyPrompt('shell',prompt,false)).toBe(false))
it.each(['C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe','C:\\Program Files\\PowerShell\\7\\pwsh.EXE','/opt/microsoft/powershell/7/pwsh','-pwsh','POWERSHELL.EXE'])('shares and executes in PowerShell %s',async program=>{
 const {control,write}=fixture(program)
 try{
  expect(await control.detectMode('ps')).toBe('shell');expect(control.grant('owner','ps','shell').controlled).toBe(true)
  expect(await control.snapshot('owner','ps')).not.toHaveProperty('promptLine')
  const code='$value = "中文 and \'quote\'"\n$value\n# preserve trailing comment'
  const task=await control.execute('owner','ps',code,async()=>{})
  const sent=write.mock.calls[0]![0] as string
  const payload = /FromBase64String\('([A-Za-z0-9+/=]+)'\)/.exec(sent)![1]!
  expect(Buffer.from(payload,'base64').toString('utf8')).toContain(`$value = "中文 and 'quote'"\n$value\n# preserve trailing comment`);expect(sent).toContain('[Console]::Write');expect(sent).toContain(`dawn;${task.id};`)
  expect(sent).not.toContain('eval ');expect(sent).not.toContain('printf ')
  expect((await control.wait('owner','ps',1)).task?.state).toBe('running')
  control.output('ps',`\x1b]7777;dawn;foreign-token;0\x07`);expect((await control.wait('owner','ps',1)).task?.state).toBe('running')
  control.output('ps',`\x1b]7777;dawn;${task.id};1\x07\r\nPS C:\\数据 folder> `)
  expect((await control.wait('owner','ps',1)).task).toMatchObject({state:'completed',exitCode:1})
 }finally{control.dispose()}
})
it('queries the current PowerShell location using a private matching frame',async()=>{
 const {control,write}=fixture('powershell.exe')
 let reading:Promise<string>|undefined
 try{
  reading=control.currentDirectory('ps');void reading.catch(()=>{})
  await vi.waitFor(()=>expect(write).toHaveBeenCalledOnce())
  const sent=write.mock.calls[0]![0] as string,token=/dawn-cwd;([a-zA-Z0-9-]+);/.exec(sent)![1]!
  expect(sent).toContain('(Get-Location).ProviderPath');expect(sent).not.toContain('pwd -P')
  control.output('ps','\x1b]7777;dawn-cwd;foreign-token;C:\\wrong\x07')
  let settled=false;void reading.then(()=>{settled=true});await new Promise(resolve=>setTimeout(resolve,5));expect(settled).toBe(false)
  control.output('ps',`\x1b]7777;dawn-cwd;${token};C:\\moved 数据\x07`)
  await control.snapshot('owner','ps').catch(()=>{}) // drains the real xterm parser without granting control
  expect(await reading).toBe('C:\\moved 数据')
 }finally{control.exited('ps');await reading?.catch(()=>{});control.dispose()}
})
it('launches the EcoAI CLI from an idle PowerShell without changing brand',async()=>{
 const {control,write}=fixture('C:\\Program Files\\PowerShell\\7\\pwsh.exe')
 try{await control.launchCli('ps','history-owner');expect(write.mock.calls).toEqual([["ecoai --resume 'history-owner'\r"]])}finally{control.dispose()}
})
it('PowerShell handoff retains human-input and late-permission barriers',async()=>{
 const {control,write}=fixture('powershell.exe');const answer=Promise.withResolvers<void>();let asked=false
 let execution:Promise<unknown>|undefined
 try{
  control.humanInput('ps','Get-Item');await expect(control.launchCli('ps')).rejects.toThrow();expect(write).not.toHaveBeenCalled()
  control.humanInput('ps','\x03');control.grant('owner','ps','shell')
  execution=control.execute('owner','ps','Get-Location',async()=>{asked=true;await answer.promise});void execution.catch(()=>{})
  await vi.waitFor(()=>expect(asked).toBe(true));control.reclaim('ps');answer.resolve()
  await expect(execution).rejects.toThrow(/控制|授权/);expect(write).not.toHaveBeenCalled()
 }finally{answer.resolve();await execution?.catch(()=>{});control.dispose()}
})
it.each([['C:\\Python313\\python.exe','>>> ','python'],['C:\\R\\bin\\Rterm.exe','> ','R']] as const)('normalizes a foreground interpreter executable %s',async(program,prompt,mode)=>{
 const {control}=fixture('powershell.exe',()=>program)
 try{control.output('ps','\r\x1b[K'+prompt);expect(await control.detectMode('ps')).toBe(mode)}finally{control.dispose()}
})
it('does not send a PowerShell wrapper to a different foreground shell after approval',async()=>{
 let program='powershell.exe';const {control,write}=fixture('powershell.exe',()=>program),answer=Promise.withResolvers<void>();let asked=false
 let execution:Promise<unknown>|undefined
 try{
  control.grant('owner','ps','shell');execution=control.execute('owner','ps','Get-Location',async()=>{asked=true;await answer.promise});void execution.catch(()=>{})
  await vi.waitFor(()=>expect(asked).toBe(true));program='bash';control.output('ps','\r\x1b[K$ ');answer.resolve()
  await expect(execution).rejects.toThrow(/程序|变化/);expect(write).not.toHaveBeenCalled()
 }finally{answer.resolve();await execution?.catch(()=>{});control.dispose()}
})
it('accepts a PowerShell prompt which wraps across physical terminal rows',async()=>{
 const control=new TerminalControl(),write=vi.fn()
 try{
  control.register({id:'ps',pid:42,cwd:'C:\\work',command:'pwsh.exe',cols:20,rows:10,write,resize:()=>{}})
  control.output('ps','PS C:\\very long data directory\\nested> ')
  await control.launchCli('ps');expect(write.mock.calls).toEqual([['ecoai\r']])
 }finally{control.dispose()}
})

it('automatic cursor replies do not revoke an explicit PowerShell handoff',()=>{
 const {control,write}=fixture('pwsh')
 try{
  const before=control.grant('owner','ps','shell')
  control.humanInput('ps','\x1b[1;1R')
  expect(control.state('ps')).toMatchObject({controlled:true,revision:before.revision})
  expect(write).not.toHaveBeenCalled()
  control.humanInput('ps','x');expect(control.state('ps').controlled).toBe(false)
 }finally{control.dispose()}
})
it('malformed OSC input cannot masquerade as a reply and preserve engine control',()=>{
 const {control}=fixture('pwsh')
 try{control.grant('owner','ps','shell');control.humanInput('ps','\x1b]11;echo injected\r\x07');expect(control.state('ps').controlled).toBe(false)}finally{control.dispose()}
})
