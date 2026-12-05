import {execFile} from 'node:child_process'
import {copyFileSync,existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {promisify} from 'node:util'
import {afterEach,expect,it} from 'vitest'
const execute=promisify(execFile),roots:string[]=[]
afterEach(()=>{for(const root of roots.splice(0))rmSync(root,{recursive:true,force:true})})
function environment(){
 const root=mkdtempSync(join(tmpdir(),'ecoai-mcp-diagnostic-test-'));roots.push(root)
 return{root,output:join(root,'report.json'),env:{...process.env,DAWN_MCP_DIAG_GC:'',DAWN_MCP_DIAG_REDIRECT:''}}
}
async function invoke(args:string[],env:NodeJS.ProcessEnv,cwd=process.cwd()){
 return execute(process.execPath,args,{env,cwd,timeout:20_000})
  .then(value=>({...value,exitCode:0}),error=>({stdout:String(error.stdout),stderr:String(error.stderr),exitCode:error.code}))
}
it('runs the standalone loopback probe and snapshots both cancellation modes before forced cleanup',async()=>{
 const {output,env}=environment()
 const result=await execute(process.execPath,['--import','tsx','scripts/diagnose-mcp-cancellation.ts','2','1',output],{env,timeout:20_000})
  .then(value=>({...value,exitCode:0}),error=>({stdout:String(error.stdout),stderr:String(error.stderr),exitCode:error.code}))
 expect(result.exitCode,result.stderr).toBe(0)
 const report=JSON.parse(readFileSync(output,'utf8'))
 expect(result.stderr).toBe('');expect(report).toMatchObject({rounds:2,concurrency:1,failures:0,stillOpenBeforeCleanup:0,forceGc:false,redirect:false})
 expect(report.results.map((row:any)=>row.streaming)).toEqual([true,false])
 for(const row of report.results){
  expect(row).toMatchObject({releasedWithin1000ms:true,observedClosed:true})
  expect(row.snapshot.calls).toEqual(['hold','echo'])
  expect(row.snapshot.closedWaits).toHaveLength(1);expect(row.snapshot.pending).toEqual([])
  expect(row.snapshot.timeline.map((event:any)=>event.event)).toContain('caller-abort')
  expect(row.snapshot.timeline.map((event:any)=>event.event)).not.toContain('forced-cleanup')
 }
})
it.each([[true,false],[false,true],[true,true]])('runs real GC=%s redirect=%s probes',async(forceGc,redirect)=>{
 const {output,env}=environment()
 const result=await invoke([...(forceGc?['--expose-gc']:[]),'--import','tsx','scripts/diagnose-mcp-cancellation.ts','4','2',output],{...env,DAWN_MCP_DIAG_GC:forceGc?'1':'',DAWN_MCP_DIAG_REDIRECT:redirect?'1':''})
 expect(result.exitCode,result.stderr).toBe(0)
 const report=JSON.parse(readFileSync(output,'utf8'))
 expect(report).toMatchObject({rounds:4,concurrency:2,forceGc,redirect,failures:0,stillOpenBeforeCleanup:0})
 expect(report.results.map((row:any)=>row.iteration)).toEqual([0,1,2,3])
 for(const row of report.results){
  expect(row).toMatchObject({releasedWithin1000ms:true,observedClosed:true})
  expect(row.snapshot.pending).toEqual([])
  expect(row.snapshot.timeline.some((event:any)=>event.event==='redirect')).toBe(redirect)
 }
})
it.each([['0','1'],['1001','1'],['2','0'],['2','1.5'],['no-rounds','1']])('rejects invalid rounds/concurrency %s/%s before writing a report',async(rounds,concurrency)=>{
 const {output,env}=environment()
 const result=await invoke(['--import','tsx','scripts/diagnose-mcp-cancellation.ts',rounds,concurrency,output],env)
 expect(result.exitCode).toBe(1);expect(result.stderr).toContain('Expected positive rounds/concurrency <= 1000')
 expect(existsSync(output)).toBe(false)
})
it('requires --expose-gc when GC diagnostics are explicitly requested',async()=>{
 const {output,env}=environment()
 const result=await invoke(['--import','tsx','scripts/diagnose-mcp-cancellation.ts','1','1',output],{...env,DAWN_MCP_DIAG_GC:'1'})
 expect(result.exitCode).toBe(1);expect(result.stderr).toContain('GC probe needs node --expose-gc')
 expect(existsSync(output)).toBe(false)
})
it('records GC and event-loop timing on the same monotonic clock as request observations',async()=>{
 const {output,env}=environment()
 const result=await invoke(['--expose-gc','--import','tsx','scripts/diagnose-mcp-cancellation.ts','2','1',output],{...env,DAWN_MCP_DIAG_GC:'1'})
 expect(result.exitCode,result.stderr).toBe(0)
 const report=JSON.parse(readFileSync(output,'utf8'))
 expect(report.timing).toMatchObject({clock:'performance.now',cpu:{user:expect.any(Number),system:expect.any(Number)},eventLoop:{maxMs:expect.any(Number),p99Ms:expect.any(Number),utilization:expect.any(Number)}})
 expect(report.timing.endedAtMs).toBeGreaterThan(report.timing.startedAtMs)
 expect(report.timing.gc.count).toBeGreaterThanOrEqual(4)
 expect(report.timing.gc.events.length).toBeGreaterThan(0)
 for(const row of report.results){
  const events=row.snapshot.timeline
  expect(events.filter((event:any)=>event.event==='gc-start')).toHaveLength(2)
  expect(events.filter((event:any)=>event.event==='gc-end')).toHaveLength(2)
  for(const event of events){expect(event.atMs).toBeGreaterThanOrEqual(report.timing.startedAtMs);expect(event.atMs).toBeLessThanOrEqual(report.timing.endedAtMs)}
 }
})
it('keeps a failed close observation in the report and exits nonzero before forced cleanup can conceal it',{timeout:20_000},async()=>{
 const {root,output,env}=environment(),repository=process.cwd()
 mkdirSync(join(root,'scripts'));mkdirSync(join(root,'tests/mcp'),{recursive:true})
 writeFileSync(join(root,'package.json'),'{"type":"module"}')
 const linkType=process.platform==='win32'?'junction':'dir'
 symlinkSync(join(repository,'src'),join(root,'src'),linkType)
 symlinkSync(join(repository,'node_modules'),join(root,'node_modules'),linkType)
 copyFileSync(join(repository,'scripts/diagnose-mcp-cancellation.ts'),join(root,'scripts/diagnose-mcp-cancellation.ts'))
 const fixture=readFileSync(join(repository,'tests/mcp/http-fixture.ts'),'utf8')
 const observation='closedWaits.push(id); pending.delete(id)'
 expect(fixture.split(observation)).toHaveLength(2)
 // Only the private observer is faulty; the real pool and network cancellation remain unchanged.
 writeFileSync(join(root,'tests/mcp/http-fixture.ts'),fixture.replace(observation,'/* injected missing close observation */'))
 const result=await invoke(['--import','tsx','scripts/diagnose-mcp-cancellation.ts','1','1',output],env,root)
 expect(result.exitCode,result.stderr).toBe(1)
 const report=JSON.parse(readFileSync(output,'utf8'))
 expect(report).toMatchObject({failures:1,stillOpenBeforeCleanup:1})
 expect(report.results[0]).toMatchObject({releasedWithin1000ms:false,observedClosed:false})
 expect(report.results[0].snapshot.pending).toHaveLength(1)
 expect(report.results[0].snapshot.pending[0].destroyed).toBe(true)
 expect(report.results[0].snapshot.timeline.map((event:any)=>event.event)).not.toContain('forced-cleanup')
})
