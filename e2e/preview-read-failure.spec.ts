import {readFileSync,writeFileSync,renameSync,realpathSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {test,expect,在项目里开会话,进坞} from './fixtures.js'
import type {RawResponse} from '../src/ui/client.js'
type Audit={captured:boolean;returned:boolean;response?:RawResponse;release:()=>void;restore:()=>void}
const hash=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex')
test.use({dawnOptions:{gitInit:true,toolCall:[
 {toolName:'write',args:{path:'old.md',content:'# OLD_PREVIEW\n'}},
 {toolName:'write',args:{path:'new.md',content:'# NEW_PREVIEW\n'}},
]}})
for(const superseded of [true,false])test(`actual file read failure is reported only while its preview is current (superseded=${superseded})`,async({dawn},info)=>{
 let page=dawn.page,installed=false
 const input=join(dawn.workspace,'input.txt');writeFileSync(input,'preserve input\n')
 expect(realpathSync(await dawn.app.evaluate(({app})=>app.getPath('userData')))).toBe(realpathSync(join(dawn.dir,'electron-user-data')))
 await 在项目里开会话(page)
 const main=page.locator('main.main')
 await main.getByRole('textbox').fill('Generate both markdown preview fixtures.')
 await main.getByRole('button',{name:'发送',exact:true}).click()
 await expect(main.getByRole('button',{name:'发送',exact:true})).toBeEnabled()
 await 进坞(page,'分析结果')
 await expect(page.getByRole('button',{name:'在文件里定位 old.md',exact:true})).toBeVisible()
 const owner=(await page.getByRole('tablist',{name:'同一处的会话'}).getByRole('tab',{selected:true}).getAttribute('data-session'))!
 const moved=join(dawn.workspace,'preserved-old.md'),old=join(dawn.workspace,'old.md'),fresh=join(dawn.workspace,'new.md')
 const before=[input,old,fresh].map(hash)
 renameSync(old,moved)
 await dawn.app.evaluate(({ipcMain},{owner})=>{
  const channel='dawn:workbench:invoke',handlers=(ipcMain as unknown as {_invokeHandlers:Map<string,(...args:unknown[])=>Promise<RawResponse>>})._invokeHandlers,original=handlers.get(channel)
  if(!original)throw Error('Missing actual IPC handler')
  const audit:Audit={captured:false,returned:false,release:()=>{},restore:()=>{audit.release();ipcMain.removeHandler(channel);ipcMain.handle(channel,original);delete (globalThis as typeof globalThis&{previewReadAudit?:Audit}).previewReadAudit}}
  ;(globalThis as typeof globalThis&{previewReadAudit?:Audit}).previewReadAudit=audit
  ipcMain.removeHandler(channel);ipcMain.handle(channel,async(...args:unknown[])=>{
   const response=await original(...args)
   if(args[1]==='readFile'&&(args[2] as {sessionId?:string;path?:string})?.sessionId===owner&&(args[2] as {path?:string}).path==='old.md'&&!audit.captured){
    audit.captured=true;audit.response=response
    // Delay the actual host error envelope; do not replace it or simulate a file error.
    return new Promise(resolve=>{audit.release=()=>{audit.returned=true;resolve(response)}})
   }
   return response
  })
 },{owner});installed=true
 let observed:unknown
 try{
  await page.getByRole('button',{name:'在文件里定位 old.md',exact:true}).click()
  await expect.poll(()=>dawn.app.evaluate(()=>(globalThis as typeof globalThis&{previewReadAudit:Audit}).previewReadAudit.captured)).toBe(true)
  const response=await dawn.app.evaluate(()=>(globalThis as typeof globalThis&{previewReadAudit:Audit}).previewReadAudit.response!)
  expect(response.ok).toBe(false);expect(response.error?.message).toContain('old.md')
  const files=()=>page.locator('.files-view')
  if(superseded){
   await files().getByRole('button',{name:/^new\.md/}).click()
   await expect(files().getByRole('heading',{name:'NEW_PREVIEW',exact:true})).toBeVisible()
  }
  await dawn.app.evaluate(()=>(globalThis as typeof globalThis&{previewReadAudit:Audit}).previewReadAudit.release())
  // A later renderer IPC roundtrip and paint drain the preceding released reply.
  await page.evaluate(async owner=>{await window.dawn!.invoke('listArtifacts',{sessionId:owner});await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))},owner)
  const notice=page.locator('.status-notice-text').filter({hasText:response.error!.message})
  if(!superseded)await expect(notice).toBeVisible()
  const staleNotices=await notice.count()
  observed={superseded,hostError:response.error,staleNotices,barrier:'later renderer IPC response plus two animation frames',files:[input,moved,fresh].map(hash)}
  writeFileSync(info.outputPath('preview-read-observations.json'),JSON.stringify(observed,null,2))
  await page.screenshot({path:info.outputPath('after-released-read.png'),animations:'disabled'})
  expect([input,moved,fresh].map(hash)).toEqual(before)
  expect(staleNotices).toBe(superseded?0:1)
  if(superseded)await expect(files().getByRole('heading',{name:'NEW_PREVIEW',exact:true})).toBeVisible()
  else{
   const preview=files().locator('.file-preview')
   await expect(preview.getByRole('alert')).toContainText('文件读取失败')
   await expect(preview.getByText('正在读文件')).toHaveCount(0)
   writeFileSync(old,readFileSync(moved),{flag:'wx'})
   await preview.getByRole('button',{name:'重试',exact:true}).click()
   await expect(preview.getByRole('heading',{name:'OLD_PREVIEW',exact:true})).toBeVisible()
   expect(hash(old)).toBe(before[1])
   await files().getByRole('button',{name:/^new\.md/}).click()
   await expect(files().getByRole('heading',{name:'NEW_PREVIEW',exact:true})).toBeVisible()
  }
  await dawn.app.evaluate(()=>(globalThis as typeof globalThis&{previewReadAudit:Audit}).previewReadAudit.restore());installed=false
  const requests=dawn.requests.length
  page=await dawn.重开()
  // Startup returns to the landing view; explicitly resume the same task.
  await page.getByRole('button',{name:/^Generate both/}).click()
  await 进坞(page,'文件')
  expect(await page.getByRole('tablist',{name:'同一处的会话'}).getByRole('tab',{selected:true}).getAttribute('data-session')).toBe(owner)
  await files().getByRole('button',{name:/^new\.md/}).click()
  await expect(files().getByRole('heading',{name:'NEW_PREVIEW',exact:true})).toBeVisible()
  expect(dawn.requests).toHaveLength(requests)
  expect([input,moved,fresh].map(hash)).toEqual(before)
  expect(await page.locator('.status-notice-text').filter({hasText:response.error!.message}).count()).toBe(0)
  await info.attach('preview-restart-observations',{body:JSON.stringify({observed,restarts:1,noRestartInference:true,inputAndFilesPreserved:true}),contentType:'application/json'})
 }finally{if(installed)await dawn.app.evaluate(()=>(globalThis as typeof globalThis&{previewReadAudit?:Audit}).previewReadAudit?.restore())}
})
