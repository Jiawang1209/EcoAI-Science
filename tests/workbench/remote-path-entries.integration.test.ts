import {expect,it} from 'vitest'
import {Client} from 'ssh2'
import {createHash} from 'node:crypto'
import {mkdir,writeFile,readFile,symlink,lstat} from 'node:fs/promises'
import {existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {RemoteExecutor} from '../../src/remote/ssh.js'
import {createWorkbenchBackend} from '../../src/workbench/backend.js'
import {WorkbenchServer} from '../../src/workbench/server.js'
import {startLoopbackSsh} from '../helpers/loopback-ssh.js'
import {memoryCredentials} from '../helpers/credentials.js'

function record(name:string,value:unknown){
 const dir=process.env.ECOAI_REMOTE_ENTRY_EVIDENCE
 if(dir){mkdirSync(dir,{recursive:true});writeFileSync(join(dir,name+'.json'),JSON.stringify(value,null,2)+'\n')}
}
const sha=(value:Buffer)=>createHash('sha256').update(value).digest('hex')
async function hash(path:string){try{return sha(await readFile(path))}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return null;throw error}}
async function entryExists(path:string){try{await lstat(path);return true}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return false;throw error}}
async function fixture(followListingLinks=false){
 const ssh=await startLoopbackSsh({allowInternalSymlinks:true,followListingLinks}),executor=new RemoteExecutor({config:ssh,createClient:()=>new Client()}),dispose:(()=>unknown)[]=[]
 try{
  await executor.connect()
  const backend=createWorkbenchBackend({projects:{} as never,projectStore:{} as never,sessions:{} as never,runs:{} as never,
   registry:{agents:{}},credentials:memoryCredentials(),events:{onAnyUpdate:()=>()=>{},on回合收尾:()=>()=>{}} as never,scratchRoot:join(ssh.workspace,'scratch'),
   remote:{store:{} as never,manager:{executorOf:()=>executor} as never},注册收摊:f=>dispose.push(f),
  })
  const server=new WorkbenchServer(backend)
  return{root:ssh.workspace,executor,server,request:(path:string)=>({connectionId:'owned-loopback',path}),async close(name:string){
   try{await Promise.allSettled(dispose.map(async f=>f()))}finally{executor.close();await ssh.close()}
   record(name+'-cleanup',{root:ssh.workspace,rootExists:existsSync(ssh.workspace),connections:ssh.connections})
   expect(existsSync(ssh.workspace)).toBe(false)
  }}
 }catch(error){executor.close();await ssh.close();throw error}
}

// The existing loopback fixture launches POSIX bash; these actual symlink cases require POSIX.
const posixIt=it.skipIf(process.platform==='win32')
posixIt.each(['','///'])('deletes an actual SFTP directory-link entry with suffix %j and preserves target bytes',async suffix=>{
 const f=await fixture(),name='directory-link-'+(suffix?'slashes':'plain'),target=join(f.root,'unselected-target'),file=join(target,'preserve.txt'),link=join(f.root,'selected-link')
 try{
  await mkdir(target);await writeFile(file,'unselected original bytes\n');await symlink(target,link)
  const before=await hash(file),result=await f.server.handle('deletePath',f.request(link+suffix)),after=await hash(file)
  record(name,{before,after,result,linkExists:await entryExists(link),targetExists:await entryExists(target)})
  expect(after).toBe(before)
  expect(result).toMatchObject({ok:true,data:{trashed:false}})
  expect(await entryExists(link)).toBe(false);expect(await entryExists(target)).toBe(true)
 }finally{await f.close(name)}
},20000)

posixIt.each(['file','dangling'] as const)('inspects and unlinks an actual SFTP %s link without opening its target',async kind=>{
 const f=await fixture(),name='entry-'+kind,target=join(f.root,'unselected.txt'),link=join(f.root,'selected-link')
 try{
  if(kind==='file')await writeFile(target,'preserve file target\n')
  await symlink(target,link)
  const before=await hash(target),size=(await lstat(link)).size,info=await f.server.handle('pathInfo',f.request(link)),deleted=await f.server.handle('deletePath',f.request(link))
  record(name,{before,after:await hash(target),size,info,deleted,linkExists:await entryExists(link)})
  expect(info).toMatchObject({ok:true,data:{directory:false,files:1,bytes:size,counted:'complete'}})
  expect(deleted).toMatchObject({ok:true});expect(await entryExists(link)).toBe(false);expect(await hash(target)).toBe(before)
 }finally{await f.close(name)}
},20000)

posixIt('rechecks followed directory-list metadata before deleting a real nested tree',async()=>{
 const f=await fixture(true),name='nested-listing-link',selected=join(f.root,'selected'),target=join(f.root,'unselected-target'),file=join(target,'preserve.txt')
 try{
  await mkdir(join(selected,'nested'),{recursive:true});await writeFile(join(selected,'nested','result.txt'),'selected data')
  await mkdir(target);await writeFile(file,'preserve despite followed listing\n');await symlink(target,join(selected,'alias'))
  expect((await f.executor.readdir(selected)).find(entry=>entry.name==='alias')?.directory).toBe(true)
  expect((await f.executor.lstat(join(selected,'alias'))).kind).toBe('other')
  const before=await hash(file),result=await f.server.handle('deletePath',f.request(selected)),after=await hash(file)
  record(name,{before,after,result,selectedExists:await entryExists(selected)})
  expect(after).toBe(before);expect(result).toMatchObject({ok:true});expect(await entryExists(selected)).toBe(false)
 }finally{await f.close(name)}
},20000)

posixIt('counts a followed directory-link listing as one entry using actual SFTP LSTAT',async()=>{
 const f=await fixture(true),name='count-listing-link',selected=join(f.root,'selected'),target=join(f.root,'unselected-target'),link=join(selected,'alias')
 try{
  await mkdir(selected);await mkdir(target);await writeFile(join(target,'preserve.txt'),'short target')
  await symlink(target,link)
  const bytes=(await lstat(link)).size,result=await f.server.handle('pathInfo',f.request(selected))
  record(name,{bytes,result})
  expect(result).toMatchObject({ok:true,data:{directory:true,files:1,bytes,counted:'complete'}})
 }finally{await f.close(name)}
},20000)

posixIt('deletes a regular directory tree over actual SFTP while preserving a sibling',async()=>{
 const f=await fixture(),name='ordinary-tree',selected=join(f.root,'selected'),sibling=join(f.root,'sibling.txt')
 try{
  await mkdir(join(selected,'nested'),{recursive:true});await writeFile(join(selected,'nested','result.txt'),'selected')
  await writeFile(sibling,'preserved sibling')
  const before=await hash(sibling),result=await f.server.handle('deletePath',f.request(selected))
  expect(result).toMatchObject({ok:true});expect(await entryExists(selected)).toBe(false);expect(await hash(sibling)).toBe(before)
  record(name,{before,after:await hash(sibling),result,selectedExists:await entryExists(selected)})
 }finally{await f.close(name)}
},20000)
