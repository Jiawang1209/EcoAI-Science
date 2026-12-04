import {expect,it,vi} from 'vitest'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createWorkbenchBackend} from '../../src/workbench/backend.js'
import {WorkbenchServer} from '../../src/workbench/server.js'
import {memoryCredentials} from '../helpers/credentials.js'

function fixture(disconnected=false){
 const root=mkdtempSync(join(tmpdir(),'ecoai-remote-entry-')),dispose:(()=>unknown)[]=[]
 const executor={
  stat:vi.fn(async(_path:string)=>({directory:false,size:9000})),
  lstat:vi.fn(async(_path:string):Promise<{kind:'directory'|'file'|'other';size:number}>=>({kind:'other',size:7})),
  readdir:vi.fn(async(_path:string):Promise<{name:string;directory:boolean;size:number;mtimeMs:number}[]>=>[]),
  unlink:vi.fn(async(_path:string)=>{}),rmdir:vi.fn(async(_path:string)=>{}),
 }
 const backend=createWorkbenchBackend({projects:{} as never,projectStore:{get:()=>undefined} as never,sessions:{} as never,runs:{} as never,
  registry:{agents:{}},credentials:memoryCredentials(),events:{onAnyUpdate:()=>()=>{},on回合收尾:()=>()=>{}} as never,scratchRoot:join(root,'scratch'),
  remote:{store:{} as never,manager:{executorOf:()=>disconnected?undefined:executor} as never},注册收摊:f=>dispose.push(f),
 })
 return{backend,server:new WorkbenchServer(backend),executor,async close(){try{await Promise.allSettled(dispose.map(async f=>f()))}finally{rmSync(root,{recursive:true,force:true})}}}
}
const remote=(path:string)=>({connectionId:'owned-test',path})

it.each(['directory','file','dangling'] as const)('counts and removes a %s link as an entry without visiting its target',async kind=>{
 const f=fixture()
 if(kind==='directory')f.executor.stat.mockResolvedValue({directory:true,size:9000})
 if(kind==='dangling')f.executor.stat.mockRejectedValue(new Error('ENOENT target'))
 try{
  expect(await f.server.handle('pathInfo',remote('/selected/link'))).toMatchObject({ok:true,data:{directory:false,files:1,bytes:7,counted:'complete'}})
  expect(await f.server.handle('deletePath',remote('/selected/link'))).toMatchObject({ok:true,data:{trashed:false}})
  expect(f.executor.unlink).toHaveBeenCalledExactlyOnceWith('/selected/link')
  expect(f.executor.readdir).not.toHaveBeenCalled();expect(f.executor.rmdir).not.toHaveBeenCalled();expect(f.executor.stat).not.toHaveBeenCalled()
 }finally{await f.close()}
})

it('rechecks a child reported as a directory before recursive deletion',async()=>{
 const f=fixture()
 f.executor.stat.mockResolvedValue({directory:true,size:0})
 f.executor.lstat.mockImplementation(async path=>({kind:path==='/selected'?'directory':'other',size:7}))
 f.executor.readdir.mockImplementation(async path=>path==='/selected'?[{name:'link',directory:true,size:9000,mtimeMs:1}]:[])
 try{
  expect(await f.server.handle('deletePath',remote('/selected'))).toMatchObject({ok:true})
  expect(f.executor.unlink).toHaveBeenCalledExactlyOnceWith('/selected/link')
  expect(f.executor.readdir).not.toHaveBeenCalledWith('/selected/link')
  expect(f.executor.rmdir).toHaveBeenCalledExactlyOnceWith('/selected')
 }finally{await f.close()}
})

it('removes ordinary nested directories even when the old listing called the child a file',async()=>{
 const f=fixture()
 f.executor.stat.mockResolvedValue({directory:true,size:0})
 f.executor.lstat.mockImplementation(async path=>({kind:path.endsWith('.txt')?'file':'directory',size:4}))
 f.executor.readdir.mockImplementation(async path=>path==='/selected'?[{name:'nested',directory:false,size:0,mtimeMs:1}]:[{name:'result.txt',directory:false,size:4,mtimeMs:1}])
 f.executor.unlink.mockImplementation(async path=>{if(!path.endsWith('.txt'))throw new Error('EISDIR')})
 try{
  expect(await f.server.handle('deletePath',remote('/selected'))).toMatchObject({ok:true})
  expect(f.executor.unlink).toHaveBeenCalledExactlyOnceWith('/selected/nested/result.txt')
  expect(f.executor.rmdir.mock.calls.map(([path])=>path)).toEqual(['/selected/nested','/selected'])
 }finally{await f.close()}
})

it.each(['/selected/link/','/selected/link////'])('strips only trailing slashes from %s before inspecting and unlinking the entry',async path=>{
 const f=fixture()
 try{
  expect(await f.server.handle('pathInfo',remote(path))).toMatchObject({ok:true,data:{directory:false,bytes:7}})
  expect(await f.server.handle('deletePath',remote(path))).toMatchObject({ok:true})
  expect(f.executor.lstat).toHaveBeenCalledWith('/selected/link')
  expect(f.executor.unlink).toHaveBeenCalledExactlyOnceWith('/selected/link')
 }finally{await f.close()}
})

it.each(['.','..','./','../','/selected/.','/selected/..','/selected/./','/selected/../',''])('rejects terminal dot/empty entry %j before remote I/O',async path=>{
 const f=fixture()
 try{
  for(const op of ['pathInfo','deletePath'])expect(await f.server.handle(op,remote(path))).toMatchObject({ok:false,error:{code:'invalid_request'}})
  for(const method of Object.values(f.executor))expect(method).not.toHaveBeenCalled()
 }finally{await f.close()}
})

it.each(['/','/selected/link/../result.txt//'])('preserves root and interior path semantics for %s',async path=>{
 const f=fixture(),expected=path==='/'?'/':'/selected/link/../result.txt'
 try{
  expect(await f.server.handle('pathInfo',remote(path))).toMatchObject({ok:true})
  expect(f.executor.lstat).toHaveBeenCalledExactlyOnceWith(expected)
 }finally{await f.close()}
})

it('counts a queued directory link once and never recurses into its target',async()=>{
 const f=fixture()
 f.executor.stat.mockResolvedValue({directory:true,size:0})
 f.executor.lstat.mockImplementation(async path=>({kind:path==='/selected'?'directory':'other',size:7}))
 f.executor.readdir.mockImplementation(async path=>path==='/selected'?[{name:'cycle',directory:true,size:9000,mtimeMs:1}]:[])
 try{
  expect(await f.server.handle('pathInfo',remote('/selected'))).toMatchObject({ok:true,data:{directory:true,files:1,bytes:7,counted:'complete'}})
  expect(f.executor.readdir).toHaveBeenCalledExactlyOnceWith('/selected')
 }finally{await f.close()}
})

it('retains the 5000-entry partial-count boundary',async()=>{
 const f=fixture()
 f.executor.stat.mockResolvedValue({directory:true,size:0});f.executor.lstat.mockResolvedValue({kind:'directory',size:0})
 f.executor.readdir.mockResolvedValue(Array.from({length:5001},(_,i)=>({name:String(i),directory:false,size:1,mtimeMs:1})))
 try{expect(await f.server.handle('pathInfo',remote('/selected'))).toMatchObject({ok:true,data:{directory:true,files:5000,bytes:5000,counted:'partial'}})}
 finally{await f.close()}
})

it('marks a best-effort directory count partial when a queued entry can no longer be inspected',async()=>{
 const f=fixture()
 f.executor.stat.mockResolvedValue({directory:true,size:0})
 f.executor.lstat.mockResolvedValueOnce({kind:'directory',size:0}).mockRejectedValue(new Error('entry changed or denied'))
 try{expect(await f.server.handle('pathInfo',remote('/selected'))).toMatchObject({ok:true,data:{directory:true,files:0,bytes:0,counted:'partial'}})}
 finally{await f.close()}
})

it('readonly denies deletion before I/O while allowing entry metadata',async()=>{
 const f=fixture(),server=new WorkbenchServer(f.backend,{readOnly:true})
 try{
  expect(await server.handle('deletePath',remote('/link'))).toMatchObject({ok:false})
  for(const method of Object.values(f.executor))expect(method).not.toHaveBeenCalled()
  expect(await server.handle('pathInfo',remote('/link'))).toMatchObject({ok:true,data:{directory:false,bytes:7}})
 }finally{await f.close()}
})

it('rejects disconnected access and propagates entry inspection errors before deletion',async()=>{
 const disconnected=fixture(true),f=fixture()
 f.executor.lstat.mockRejectedValue(new Error('permission denied by fixture'))
 try{
  for(const op of ['pathInfo','deletePath']){
   expect(await disconnected.server.handle(op,remote('/link'))).toMatchObject({ok:false,error:{code:'invalid_request',message:expect.stringContaining('还没连上')}})
   expect(await f.server.handle(op,remote('/link'))).toMatchObject({ok:false,error:{code:'invalid_request',message:expect.stringContaining('permission denied')}})
  }
  expect(f.executor.unlink).not.toHaveBeenCalled()
 }finally{await disconnected.close();await f.close()}
})
