import {afterEach,expect,it,vi} from 'vitest'
import {existsSync,mkdirSync,mkdtempSync,readFileSync,realpathSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {browser工具定义,工作区内写入目标} from '../../src/tools/browser/tools.js'

const hooks=vi.hoisted(()=>({beforeOpen:undefined as ((path:unknown)=>void)|undefined,nonRegular:false}))
vi.mock('node:fs',async original=>{
  const fs=await original<typeof import('node:fs')>()
  return {...fs,openSync:(...args:Parameters<typeof fs.openSync>)=>{hooks.beforeOpen?.(args[0]);return fs.openSync(...args)},
    fstatSync:(...args:Parameters<typeof fs.fstatSync>)=>hooks.nonRegular?{isFile:()=>false}:fs.fstatSync(...args)}
})
vi.mock('../../src/tools/browser/session.js',async original=>({...await original<object>(),要页面:async()=>({request:{get:async()=>({ok:()=>true,body:async()=>Buffer.from('downloaded bytes')})}})}))
const roots:string[]=[]
function fixture(){const root=mkdtempSync(join(tmpdir(),'ecoai-browser-download-'));roots.push(root);const ws=join(root,'workspace'),outside=join(root,'outside');mkdirSync(ws);mkdirSync(outside);return{root,ws,outside}}
const download=(ws:string,path:string)=>browser工具定义(ws).flatMap(f=>f.工具).find(t=>t.name==='browser_download')!.execute({url:'http://localhost/file.csv',save_as:path})
afterEach(()=>{hooks.beforeOpen=undefined;hooks.nonRegular=false;for(const root of roots.splice(0))rmSync(root,{recursive:true,force:true})})

it('downloads new nested files and replaces ordinary files with exact response bytes',async()=>{
  const {ws}=fixture();await download(ws,'new/结果.csv');expect(readFileSync(join(ws,'new/结果.csv'),'utf8')).toBe('downloaded bytes')
  writeFileSync(join(ws,'new/结果.csv'),'long previous content must be truncated');await download(ws,'new/结果.csv')
  expect(readFileSync(join(ws,'new/结果.csv'),'utf8')).toBe('downloaded bytes')
})
it('rejects a linked parent before creating descendants outside the workspace',()=>{
  const {ws,outside}=fixture();symlinkSync(outside,join(ws,'link'),'dir')
  expect(()=>工作区内写入目标(ws,'link/new/nested/file.csv')).toThrow(/符号链接|工作区之外/)
  expect(existsSync(join(outside,'new'))).toBe(false)
})
it.each([false,true])('refuses a final symlink without overwriting or creating its external target (dangling=%s)',async dangling=>{
  const {ws,outside}=fixture(),target=join(outside,'protected.csv');if(!dangling)writeFileSync(target,'preserve external content')
  symlinkSync(target,join(ws,'result.csv'))
  await expect(download(ws,'result.csv')).rejects.toThrow()
  expect(existsSync(target)).toBe(!dangling)
  if(!dangling)expect(readFileSync(target,'utf8')).toBe('preserve external content')
})
it.each(['/absolute.csv','../outside/file.csv','C:\\file.csv','C:file.csv','\\\\server\\share\\file.csv','\\rooted.csv'])('rejects non-workspace path %s before side effects',path=>{
  const {ws}=fixture();expect(()=>工作区内写入目标(ws,path)).toThrow(/绝对路径|工作区之外|工作区内/)
})
it('refuses a final link inserted after path validation and before descriptor opening',async()=>{
  const {ws,outside}=fixture(),target=join(outside,'protected.csv');writeFileSync(target,'preserve external content')
  let injected=false
  hooks.beforeOpen=path=>{if(String(path)===join(realpathSync(ws),'race.csv')){hooks.beforeOpen=undefined;injected=true;symlinkSync(target,join(ws,'race.csv'))}}
  await expect(download(ws,'race.csv')).rejects.toThrow()
  expect(injected).toBe(true)
  expect(readFileSync(target,'utf8')).toBe('preserve external content')
})
it('checks the opened descriptor before truncating a non-regular target',async()=>{
  const {ws}=fixture();writeFileSync(join(ws,'result.csv'),'keep existing bytes');hooks.nonRegular=true
  await expect(download(ws,'result.csv')).rejects.toThrow(/普通文件/)
  expect(readFileSync(join(ws,'result.csv'),'utf8')).toBe('keep existing bytes')
})
