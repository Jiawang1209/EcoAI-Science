import {expect,it} from 'vitest'
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {withEvaluationRoot,prepareEvaluationOutput,withEvaluationSignals,interruptEvaluation,createEvaluationHostLease,readEvaluationHostRoot} from '../../scripts/evaluation-scope.js'

it('cleans every acquired resource and its private root after setup failure even if one close rejects',async()=>{
 let root='',closed=false
 await expect(withEvaluationRoot('ecoai-scope-',undefined,async scope=>{
  root=scope.root
  scope.defer(async()=>{closed=true})
  scope.defer(async()=>{throw new Error('close failed')})
  throw new Error('setup failed')
 })).rejects.toThrow(/evaluation cleanup/)
 expect(closed).toBe(true);expect(existsSync(root)).toBe(false)
})
it('an aborted wait stops promptly, drains its owner and removes the private root',async()=>{
 const controller=new AbortController();let root='',closed=false
 const pending=withEvaluationRoot('ecoai-scope-',controller.signal,async scope=>{
  root=scope.root;scope.defer(async()=>{closed=true})
  await scope.until(()=>false)
 })
 controller.abort()
 await expect(pending).rejects.toThrow(/abort/i)
 expect(closed).toBe(true);expect(existsSync(root)).toBe(false)
})
it('rejects existing owned evidence before writing and leaves its bytes untouched',()=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-evidence-'))
 try{
  writeFileSync(join(root,'baseline.json'),'retained')
  expect(()=>prepareEvaluationOutput(root,['baseline.json','baseline.md'])).toThrow(/已存在/)
  expect(readFileSync(join(root,'baseline.json'),'utf8')).toBe('retained')
 }finally{rmSync(root,{recursive:true,force:true})}
})
it('installs command signal handling only for the owning invocation and awaits its cleanup',async()=>{
 const before=process.listenerCount('SIGTERM');let closed=false
 await expect(withEvaluationSignals(async signal=>{
  expect(process.listenerCount('SIGTERM')).toBe(before+1)
  return withEvaluationRoot('ecoai-signal-',signal,async scope=>{
   scope.defer(async()=>{closed=true})
   process.emit('SIGTERM','SIGTERM')
   await scope.until(()=>false)
  })
 })).rejects.toThrow(/abort/i)
 expect(closed).toBe(true);expect(process.listenerCount('SIGTERM')).toBe(before)
})
it('a failed intervention waits for the started executor to drain before releasing its root',async()=>{
 let drained=false,root=''
 await expect(withEvaluationRoot('ecoai-interruption-',undefined,async scope=>{
  root=scope.root
  return interruptEvaluation(async signal=>{
   await new Promise<void>(resolve=>signal.addEventListener('abort',()=>setTimeout(resolve,30),{once:true}))
   expect(existsSync(root)).toBe(true)
   drained=true
  },async()=>{throw new Error('intervention failed')})
 })).rejects.toThrow('intervention failed')
 expect(drained).toBe(true);expect(existsSync(root)).toBe(false)
})
it('requires a matching parent ownership lease before the Electron host can use a profile',async()=>{
 expect(()=>readEvaluationHostRoot({})).toThrow(/父进程/)
 await withEvaluationRoot('ecoai-host-lease-',undefined,async scope=>{
  const env=createEvaluationHostLease(scope.root)
  expect(readEvaluationHostRoot(env)).toBe(scope.root)
  expect(()=>readEvaluationHostRoot({...env,ECOAI_EVALUATION_HOST_TOKEN:'wrong-owner'})).toThrow(/所有权/)
 })
})
