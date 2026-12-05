import {mkdirSync,writeFileSync,readFileSync,renameSync,existsSync,realpathSync} from 'node:fs'
import {join,basename,relative} from 'node:path'
import {createHash} from 'node:crypto'
import {test,expect,在项目里开会话,进坞} from './fixtures.js'
import type {ResponseOf} from '../src/protocol/index.js'
type TrashAudit={calls:string[];pending?:{path:string;resolve:()=>void;reject:(e:Error)=>void};complete:()=>void;restore:()=>void}
const hash=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex')
const cases=[
 {name:'absolute file',selected:'out/result.md',remove:'out/result.md',absolute:true,clear:true},
 {name:'absolute descendant',selected:'out/result.md',remove:'out',absolute:true,clear:true},
 {name:'prefix sibling',selected:'out2/sibling.md',remove:'out',absolute:true,clear:false},
 {name:'relative file',selected:'out/result.md',remove:'out/result.md',absolute:false,clear:true},
]
for(const spec of cases)test(`restored selection is cleared only when actually deleted: ${spec.name}`,async({dawn},info)=>{
 let page=dawn.page,installed=false
 const other=join(dawn.dir,'other-owner'),trash=join(dawn.dir,'private-trash')
 for(const path of [other,trash,join(dawn.workspace,'out'),join(dawn.workspace,'out2')])mkdirSync(path,{recursive:true})
 const contents:Record<string,string>={'input.txt':'preserve input\n','keep.md':'# KEEP_PROOF\n','out/result.md':'# SELECTED_PREVIEW\n','out/extra.csv':'x\n1\n','out2/sibling.md':'# SELECTED_PREVIEW\n'}
 for(const [path,text] of Object.entries(contents))writeFileSync(join(dawn.workspace,path),text)
 writeFileSync(join(other,'other.md'),'# OTHER_OWNER\n')
 expect(realpathSync(await dawn.app.evaluate(({app})=>app.getPath('userData')))).toBe(realpathSync(join(dawn.dir,'electron-user-data')))
 await 在项目里开会话(page)
 const owner=(await page.getByRole('tablist',{name:'同一处的会话'}).getByRole('tab',{selected:true}).getAttribute('data-session'))!
 const projects=await page.evaluate(async()=>(await window.dawn!.invoke('listProjects',{})).data as ResponseOf<'listProjects'>)
 const project=projects.find(p=>realpathSync(p.workspace)===realpathSync(dawn.workspace))!
 expect(project).toBeTruthy()
 const setup=await page.evaluate(async({owner,other})=>{
  await window.dawn!.invoke('renameSession',{sessionId:owner,title:'删除预览甲'})
  const providers=(await window.dawn!.invoke('getProviders',{})).data as ResponseOf<'getProviders'>
  const created=await window.dawn!.invoke('createTask',{agentId:providers.agents.find(a=>a.kind==='native')!.agentId,workspace:other})
  if(!created.ok)throw Error(created.error?.message)
  const task=created.data as ResponseOf<'createTask'>
  await window.dawn!.invoke('renameSession',{sessionId:task.sessionId!,title:'删除预览乙'})
  return task.sessionId!
 },{owner,other})
 await page.reload()
 for(const row of await page.locator('.proj-list .proj-item').all())if(await row.locator('.proj-session-list').count()===0)await row.locator('.row').first().click()
 await page.getByRole('button',{name:/^删除预览甲(?: |$)/}).click();await 进坞(page,'文件')
 const files=()=>page.locator('.right-dock .files-view')
 const folder=spec.selected.split('/')[0]!
 await files().getByRole('button',{name:folder,exact:true}).click()
 await files().getByRole('button',{name:new RegExp(`^${basename(spec.selected).replaceAll('.','\\.')}`)}).click()
 await expect(files().getByRole('heading',{name:'SELECTED_PREVIEW',exact:true})).toBeVisible()
 let key=''
 await expect.poll(async()=>{
  key=await page.evaluate(({projectId,path})=>Object.keys(localStorage).find(key=>key.startsWith(`dawn.files.本机:${projectId}:`)&&key.endsWith('.memory')&&JSON.parse(localStorage.getItem(key)!).selected===path)??'',{projectId:project.projectId,path:spec.selected})
  return key.length>0
 }).toBe(true)
 // A legal persisted absolute selection is an existing accepted browser-memory form.
 // Switch away before editing this private metadata, then let the real restore effect read it.
 await page.getByRole('button',{name:/^删除预览乙(?: |$)/}).click()
 await expect(files().locator('.files-breadcrumbs [aria-current="location"]')).toHaveText('other-owner')
 const selected=spec.absolute?join(project.workspace,spec.selected):spec.selected
 await page.evaluate(({key,selected})=>{const memory=JSON.parse(localStorage.getItem(key)!);localStorage.setItem(key,JSON.stringify({...memory,selected}))},{key,selected})
 await page.getByRole('button',{name:/^删除预览甲(?: |$)/}).click()
 await expect(files().getByRole('heading',{name:'SELECTED_PREVIEW',exact:true})).toBeVisible()
 await expect.poll(()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).selected,key)).toBe(selected)
 const before=Object.fromEntries(Object.keys(contents).map(path=>[path,hash(join(dawn.workspace,path))]))
 const target=join(dawn.workspace,spec.remove),allowed=realpathSync(target)
 expect(relative(realpathSync(dawn.workspace),allowed).startsWith('..')).toBe(false)
 await dawn.app.evaluate(({shell},allowed)=>{
  const original=shell.trashItem
  const audit:TrashAudit={calls:[],complete:()=>{const p=audit.pending;delete audit.pending;p?.resolve()},restore:()=>{audit.pending?.reject(Error('Isolated trash adapter closed'));delete audit.pending;shell.trashItem=original;delete (globalThis as typeof globalThis&{previewTrashAudit?:TrashAudit}).previewTrashAudit}}
  shell.trashItem=async path=>{
   if(path!==allowed)throw Error('Trash request is outside the exact isolated fixture allowlist')
   audit.calls.push(path)
   await new Promise<void>((resolve,reject)=>{audit.pending={path,resolve,reject}})
  }
  ;(globalThis as typeof globalThis&{previewTrashAudit?:TrashAudit}).previewTrashAudit=audit
 },allowed);installed=true
 try{
  const isDir=spec.remove==='out',name=basename(spec.remove)
  await files().getByRole('button',{name:`${isDir?'目录':'文件'}操作：${name}`,exact:true}).click()
  await page.getByRole('menuitem',{name:'删除',exact:true}).click()
  const dialog=page.getByRole('dialog')
  if(isDir)await expect(dialog).toContainText('2 个文件')
  await expect(dialog).toContainText('可以从废纸篓找回来')
  await dialog.getByRole('button',{name:'移到废纸篓',exact:true}).click()
  await expect.poll(()=>dawn.app.evaluate(()=>(globalThis as typeof globalThis&{previewTrashAudit:TrashAudit}).previewTrashAudit.pending?.path)).toBe(allowed)
  // Only the OS trash exit is adapted. The real host path guard and UI request already ran.
  const preserved=join(trash,basename(spec.remove));renameSync(allowed,preserved)
  await dawn.app.evaluate(()=>(globalThis as typeof globalThis&{previewTrashAudit:TrashAudit}).previewTrashAudit.complete())
  await page.evaluate(async projectId=>{await window.dawn!.invoke('listDirectory',{projectId,path:''});await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))},project.projectId)
  const actual=Object.fromEntries(Object.keys(contents).map(path=>{
   const moved=path===spec.remove||path.startsWith(`${spec.remove}/`)
   const at=moved?join(preserved,path===spec.remove?'':path.slice(spec.remove.length+1)):join(dawn.workspace,path)
   return[path,hash(at)]
  }))
  expect(existsSync(target)).toBe(false);expect(actual).toEqual(before)
  const previews=await files().getByRole('heading',{name:'SELECTED_PREVIEW',exact:true}).count()
  const record={...spec,owner,otherOwner:setup,key,restoredSelected:selected,actualPreviewCount:previews,hostTrashCalls:await dawn.app.evaluate(()=>(globalThis as typeof globalThis&{previewTrashAudit:TrashAudit}).previewTrashAudit.calls),before,after:actual,adapter:'Only shell.trashItem replaced with exact-allowlist rename into this private fixture; system trash not used'}
  writeFileSync(info.outputPath('preview-delete-observations.json'),JSON.stringify(record,null,2))
  await page.screenshot({path:info.outputPath('after-delete.png'),animations:'disabled'})
  expect(previews).toBe(spec.clear?0:1)
  await expect.poll(()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).selected??null,key)).toBe(spec.clear?null:selected)
  await dawn.app.evaluate(()=>(globalThis as typeof globalThis&{previewTrashAudit:TrashAudit}).previewTrashAudit.restore());installed=false
  const requests=dawn.requests.length;page=await dawn.重开()
  await page.getByRole('button',{name:/^删除预览甲(?: |$)/}).click();await 进坞(page,'文件')
  await files().getByRole('button',{name:/^keep\.md/}).click()
  await expect(files().getByRole('heading',{name:'KEEP_PROOF',exact:true})).toBeVisible()
  expect(existsSync(target)).toBe(false);expect(hash(join(dawn.workspace,'input.txt'))).toBe(before['input.txt'])
  expect(dawn.requests.length).toBe(requests);expect(requests).toBe(0)
  await info.attach('preview-delete-restart',{body:JSON.stringify({name:spec.name,restarts:1,newInference:0,inputPreserved:true,deletedTargetStillAbsent:true,originalContentsPreserved:actual}),contentType:'application/json'})
 }finally{if(installed)await dawn.app.evaluate(()=>(globalThis as typeof globalThis&{previewTrashAudit?:TrashAudit}).previewTrashAudit?.restore())}
})
