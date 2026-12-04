/** Ownership for disposable evaluation resources; no formal application state. */
import {lstatSync,mkdtempSync,mkdirSync,rmSync,writeFileSync,readFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {tmpdir} from 'node:os'
import {join,isAbsolute} from 'node:path'

export interface EvaluationScope {
 root:string
 signal:AbortSignal
 defer:(close:()=>void|Promise<void>)=>void
 until:(test:()=>boolean,timeout?:number)=>Promise<void>
}

export async function withEvaluationRoot<T>(prefix:string,signal:AbortSignal|undefined,work:(scope:EvaluationScope)=>Promise<T>):Promise<T>{
 signal?.throwIfAborted()
 const root=mkdtempSync(join(tmpdir(),prefix)),close:(()=>void|Promise<void>)[]=[],errors:unknown[]=[]
 let result:T|undefined
 const ownedSignal=signal??new AbortController().signal
 try{
  result=await work({root,signal:ownedSignal,defer:fn=>{close.push(fn)},until:async(test,timeout=40000)=>{
   const deadline=Date.now()+timeout
   for(;;){
    ownedSignal.throwIfAborted()
    if(test())return
    if(Date.now()>=deadline)throw new Error('Evaluation wait timed out')
    await new Promise<void>(resolve=>setTimeout(resolve,10))
   }
  }})
  ownedSignal.throwIfAborted()
 }catch(error){errors.push(error)}
 // Each acquired resource closes even if a previous close rejected. Remove only our own root last.
 for(const fn of close.reverse())try{await fn()}catch(error){errors.push(error)}
 try{rmSync(root,{recursive:true,force:true})}catch(error){errors.push(error)}
 if(errors.length===1)throw errors[0]
 if(errors.length)throw new AggregateError(errors,'evaluation cleanup failed')
 return result as T
}

export function prepareEvaluationOutput(destination:string,names:readonly string[]){
 mkdirSync(destination,{recursive:true})
 for(const name of names){
  try{lstatSync(join(destination,name))}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')continue;throw error}
  throw new Error('评测输出已存在，不覆盖旧证据：'+name)
 }
 // A failed/interrupted attempt also owns its destination. Concurrent starts cannot both claim it.
 const marker=join(destination,'.'+names[0]+'.started')
 try{writeFileSync(marker,JSON.stringify({startedAt:new Date().toISOString(),reports:names})+'\n',{flag:'wx',mode:0o600})}
 catch(error){if((error as NodeJS.ErrnoException).code==='EEXIST')throw new Error('评测尝试已存在，不覆盖旧证据');throw error}
}

export async function withEvaluationSignals<T>(work:(signal:AbortSignal)=>Promise<T>):Promise<T>{
 const controller=new AbortController(),cancel=()=>controller.abort()
 process.on('SIGINT',cancel);process.on('SIGTERM',cancel)
 try{return await work(controller.signal)}
 finally{process.off('SIGINT',cancel);process.off('SIGTERM',cancel)}
}

/** A scripted interruption owns the pending run even when its readiness probe fails. */
export async function interruptEvaluation<T>(start:(signal:AbortSignal)=>Promise<T>,ready:()=>Promise<void>):Promise<T>{
 const controller=new AbortController(),errors:unknown[]=[]
 // Observe rejection immediately while the independent readiness probe is still waiting.
 const pending=start(controller.signal).then(value=>({ok:true as const,value}),error=>({ok:false as const,error}))
 try{await ready()}catch(error){errors.push(error)}
 controller.abort()
 const result=await pending
 if(!result.ok)errors.push(result.error)
 if(errors.length===1)throw errors[0]
 if(errors.length)throw new AggregateError(errors,'evaluation interruption failed')
 return (result as {ok:true;value:T}).value
}

/** The Node parent removes this profile after Electron exits and finishes its shutdown writes. */
export function createEvaluationHostLease(root:string):Record<string,string>{
 const token=randomUUID()
 writeFileSync(join(root,'.evaluation-host-owner.json'),JSON.stringify({kind:'ecoai-science-evaluation',token}),{flag:'wx',mode:0o600})
 return{ECOAI_EVALUATION_HOST_ROOT:root,ECOAI_EVALUATION_HOST_TOKEN:token}
}

export function readEvaluationHostRoot(env:NodeJS.ProcessEnv=process.env):string{
 const root=env.ECOAI_EVALUATION_HOST_ROOT,token=env.ECOAI_EVALUATION_HOST_TOKEN
 if(!root||!isAbsolute(root)||!token||!lstatSync(root).isDirectory())throw new Error('需要 Node 评测父进程拥有的私有目录')
 const file=join(root,'.evaluation-host-owner.json')
 if(!lstatSync(file).isFile())throw new Error('评测宿主目录所有权无效')
 const owner:unknown=JSON.parse(readFileSync(file,'utf8'))
 if(!owner||typeof owner!=='object'||!('kind' in owner)||owner.kind!=='ecoai-science-evaluation'||!('token' in owner)||owner.token!==token)throw new Error('评测宿主目录所有权无效')
 return root
}
