import {expect,it} from 'vitest'
import {spawn,execFileSync} from 'node:child_process'
import {mkdtempSync,mkdirSync,readdirSync,rmSync,existsSync} from 'node:fs'
import {once} from 'node:events'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {collectTree,killOwnedProcessTree} from '../../src/runtime/process-tree.js'

it.skipIf(process.platform==='win32').each(['SIGINT','SIGTERM'] as const)('%s drains an actual offline Pi child and removes its private runtime root',async signal=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-cli-cancel-')),scratch=join(root,'tmp'),out=join(root,'reports')
 mkdirSync(scratch,{mode:0o700})
 const child=spawn(process.execPath,['--import','tsx',resolve('scripts/evaluate-science-pipeline.ts'),out],{env:{...process.env,TMPDIR:scratch},stdio:['ignore','pipe','pipe']})
 const closed=once(child,'close'),agents:number[]=[];let errors=''
 child.stderr.on('data',data=>{errors+=String(data)})
 child.stdout.resume()
 const stillAgent=(pid:number)=>{try{return execFileSync('ps',['-p',String(pid),'-o','args='],{encoding:'utf8'}).includes(resolve('dist/electron/subagent-child.js'))}catch{return false}}
 try{
  await expect.poll(()=>{
   for(const pid of collectTree(child.pid!).pids)if(pid!==child.pid&&stillAgent(pid)&&!agents.includes(pid))agents.push(pid)
   return agents.length
  },{timeout:15000,interval:50}).toBeGreaterThan(0)
  expect(readdirSync(scratch).some(name=>name.startsWith('ecoai-science-baseline-'))).toBe(true)
  child.kill(signal)
  expect(await closed,errors).toEqual([1,null])
  await expect.poll(()=>agents.filter(stillAgent),{timeout:5000}).toEqual([])
  expect(readdirSync(scratch).filter(name=>name.startsWith('ecoai-'))).toEqual([])
  expect(existsSync(join(out,'.baseline.json.started'))).toBe(true)
 }finally{
  if(child.exitCode===null&&child.signalCode===null)killOwnedProcessTree(child)
  for(const pid of agents)if(stillAgent(pid)){try{process.kill(-pid,'SIGKILL')}catch{};try{process.kill(pid,'SIGKILL')}catch{}}
  rmSync(root,{recursive:true,force:true})
 }
},30000)
