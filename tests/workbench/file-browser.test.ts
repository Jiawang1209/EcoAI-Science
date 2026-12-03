import {expect,it,vi} from 'vitest'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,realpathSync,symlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,posix} from 'node:path'
import {createWorkbenchBackend,type WorkbenchBackendOptions} from '../../src/workbench/backend.js'
import {WorkbenchServer} from '../../src/workbench/server.js'
import {memoryCredentials} from '../helpers/credentials.js'

function fixture(options:Pick<WorkbenchBackendOptions,'remote'|'readOnly'>={}){
 const root=mkdtempSync(join(tmpdir(),'ecoai-file-browser-')),workspace=join(root,'project'),sibling=join(root,'sibling')
 mkdirSync(workspace);mkdirSync(sibling);writeFileSync(join(sibling,'outside.txt'),'human preview')
 const project={projectId:'p',workspace},session={sessionId:'s',projectId:'p',workspace},opened:string[]=[],dispose:(()=>unknown)[]=[]
 const backend=createWorkbenchBackend({
  projects:{} as never,projectStore:{get:(id:string)=>id==='p'?project:undefined} as never,
  sessions:{get:(id:string)=>id==='s'?session:undefined} as never,runs:{} as never,registry:{agents:{}},credentials:memoryCredentials(),
  events:{onAnyUpdate:()=>()=>{},on回合收尾:()=>()=>{}} as never,scratchRoot:join(root,'scratch'),
  openPath:async path=>{opened.push(path);return ''},注册收摊:f=>dispose.push(f),...options,
 })
 return{root,workspace,sibling,project,session,backend,server:new WorkbenchServer(backend,{readOnly:options.readOnly??false}),opened,
  async cleanup(){try{await Promise.allSettled(dispose.map(async f=>f()))}finally{rmSync(root,{recursive:true,force:true})}}}
}

it('human browsing crosses a project boundary without changing the authoritative owner or legacy guards',async()=>{
 const f=fixture()
 try{
  const origin=realpathSync(f.workspace),outside=realpathSync(f.sibling),path=join(outside,'outside.txt')
  for(const owner of [{projectId:'p'},{sessionId:'s'}]){
   expect(await f.server.handle('browseDirectory',{...owner,initialPath:f.sibling})).toMatchObject({ok:true,data:{path:origin,projectPath:origin}})
   expect(await f.server.handle('browseDirectory',{...owner,path:outside})).toMatchObject({ok:true,data:{path:outside,projectPath:origin}})
   expect(await f.server.handle('readBrowserFile',{...owner,path})).toMatchObject({ok:true,data:{kind:'text',text:'human preview'}})
   expect(await f.server.handle('searchBrowserFiles',{...owner,path:outside,query:'outside'})).toMatchObject({ok:true,data:{matches:[{path,kind:'file'}]}})
   for(const op of ['listDirectory','readFile','searchFiles'])for(const attempt of [path,'../sibling/outside.txt']){
    expect(await f.server.handle(op,{...owner,path:attempt,...(op==='searchFiles'?{query:'outside'}:{})})).toMatchObject({ok:false})
   }
  }
  expect(f.project.workspace).toBe(f.workspace);expect(f.session.workspace).toBe(f.workspace)
  expect(await f.server.handle('browseDirectory',{sessionId:'missing'})).toMatchObject({ok:false,error:{code:'not_found'}})
  expect(await f.server.handle('readBrowserFile',{sessionId:'s',path:f.sibling})).toMatchObject({ok:false})
 }finally{await f.cleanup()}
})

it('system opening requires a local ordinary absolute target and readonly blocks its side effect',async()=>{
 const f=fixture()
 try{
  const path=join(f.sibling,'outside.txt'),link=join(f.workspace,'linked.txt');symlinkSync(path,link)
  expect(await f.server.handle('openBrowserFile',{sessionId:'s',path:link})).toMatchObject({ok:true,data:{}})
  expect(f.opened).toEqual([realpathSync(path)])
  for(const request of [{sessionId:'s',path:'linked.txt'},{connectionId:'r',path},{sessionId:'s',path:f.sibling}]){
   expect(await f.server.handle('openBrowserFile',request)).toMatchObject({ok:false})
  }
  expect(await new WorkbenchServer(f.backend,{readOnly:true}).handle('openBrowserFile',{sessionId:'s',path})).toMatchObject({ok:false,error:{code:'invalid_request'}})
  expect(f.opened).toHaveLength(1)
 }finally{await f.cleanup()}
 const ro=fixture({readOnly:true})
 try{
  const path=join(ro.sibling,'outside.txt')
  expect(await ro.server.handle('readBrowserFile',{sessionId:'s',path})).toMatchObject({ok:true})
  await expect(ro.backend.openBrowserFile({sessionId:'s',path})).rejects.toThrow()
  expect(ro.opened).toEqual([])
 }finally{await ro.cleanup()}
})

it('remote browser keeps POSIX roots and origin, skips linked directories and refuses non-ordinary files',async()=>{
 const read=vi.fn(async()=>Buffer.from('data')),list=vi.fn(async(path:string)=>path==='/'?[
  {name:'file.txt',directory:false,size:4,mtimeMs:1000},{name:'loop',directory:true,size:0,mtimeMs:1000},
 ]:[])
 const executor={realpath:async(path:string)=>posix.resolve('/home/user',path),
  lstat:async(path:string)=>({kind:path==='/loop'||path==='/pipe.txt'?'other':path.endsWith('.txt')?'file':'directory',size:4,mtime:1}),
  stat:async(path:string)=>({directory:!path.endsWith('.txt'),size:4}),readdir:list,readFile:read}
 const f=fixture({remote:{store:{} as never,manager:{executorOf:()=>executor} as never}})
 try{
  expect(await f.server.handle('browseDirectory',{connectionId:'r',path:'/',initialPath:'/home/user/project'})).toMatchObject({ok:true,data:{path:'/',parentPath:null,projectPath:'/home/user/project',entries:[expect.objectContaining({modifiedAt:'1970-01-01T00:00:01.000Z'}),expect.any(Object)]}})
  expect(await f.server.handle('searchBrowserFiles',{connectionId:'r',path:'/',query:'file'})).toMatchObject({ok:true,data:{matches:[{path:'/file.txt',kind:'file'}],visited:2}})
  expect(list).not.toHaveBeenCalledWith('/loop')
  expect(await f.server.handle('readBrowserFile',{connectionId:'r',path:'/file.txt'})).toMatchObject({ok:true,data:{text:'data'}})
  expect(await f.server.handle('readBrowserFile',{connectionId:'r',path:'/pipe.txt'})).toMatchObject({ok:false})
  expect(read).toHaveBeenCalledTimes(1)
 }finally{await f.cleanup()}
})

it('a disconnected remote browser never falls back to the local filesystem or silently connects',async()=>{
 const f=fixture({remote:{store:{} as never,manager:{executorOf:()=>undefined} as never}})
 try{for(const op of ['browseDirectory','readBrowserFile','searchBrowserFiles']){
  expect(await f.server.handle(op,{connectionId:'r',path:join(f.sibling,'outside.txt'),...(op==='searchBrowserFiles'?{query:'outside'}:{})})).toMatchObject({ok:false,error:{code:'invalid_request',message:expect.stringContaining('还没连上')}})
 }}finally{await f.cleanup()}
})
