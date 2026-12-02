/** Filesystem identity checks for frozen task paths; never an arbitrary-shell sandbox. */
import {realpathSync,statSync} from 'node:fs'
import {resolve} from 'node:path'
import type {TaskScope} from '../protocol/task-contract.js'
import {canonicalOutputPaths} from '../bot/output-locks.js'

export function taskPathIssue(scope:TaskScope,workspace:string):string|undefined{
 if(scope.pathBindings){
  let root:string
  try{root=realpathSync(workspace)}catch{return '任务工作目录无法核验'}
  for(const binding of scope.pathBindings){
   const current=canonicalOutputPaths([binding.path],workspace)?.[0]
   if(current!==resolve(root,binding.canonical))return `批准的文件路径已变化，未执行：${binding.path}`
  }
 }
 for(const path of scope.outputs){
  try{
   const file=statSync(resolve(workspace,path))
   if(file.isFile()&&file.nlink>1)return `产物存在硬链接别名，不允许写入：${path}`
   if(scope.pathBindings&&!file.isFile())return `批准的产物必须是普通文件：${path}`
  }catch(error){
   if(!['ENOENT','ENOTDIR'].includes((error as NodeJS.ErrnoException).code??''))return `产物物理路径无法核验：${path}`
  }
 }
 return undefined
}
