import { test, expect, 进坞, 在项目里开会话 } from "./fixtures.js"
import { mkdirSync, writeFileSync, readFileSync, realpathSync, symlinkSync } from "node:fs"
import { join } from "node:path"
import { startLoopbackSsh } from '../tests/helpers/loopback-ssh.js'

async function call(page:import('@playwright/test').Page,op:string,request:unknown={}){
 return page.evaluate(async({op,request})=>{
  const response=await window.dawn!.invoke(op,request as never)
  if(!response.ok)throw new Error(`${op}: ${JSON.stringify(response.error)}`)
  return response.data as any
 },{op,request})
}

async function address(page:import('@playwright/test').Page,path:string){
 const files=page.locator('.right-dock .files-view')
 await files.getByRole('button',{name:'输入目录路径',exact:true}).click()
 const box=files.getByRole('textbox',{name:'跳到路径',exact:true})
 await box.fill(path);await box.press('Enter')
}

test('corrupt remembered paths are discarded before real file IPC and a valid CSV remains usable',async({dawn},info)=>{
 const {page,app,workspace}=dawn,root=realpathSync(workspace),fixture=join(workspace,'control-memory-proof.csv'),csv='name,value\nCORRUPT_MEMORY_RECOVERED,7\n'
 writeFileSync(fixture,csv)
 await 在项目里开会话(page);await 进坞(page,'文件');await address(page,root)
 const memoryKey=()=>page.evaluate(root=>Object.keys(localStorage).find(key=>{
  if(!key.startsWith('dawn.files.本机:')||!key.endsWith('.memory'))return false
  try{return JSON.parse(localStorage.getItem(key)!).directory===root}catch{return false}
 }),root)
 await expect.poll(memoryKey).toBeTruthy();const key=(await memoryKey())!
 await app.evaluate(({ipcMain})=>{
  const channel='dawn:workbench:invoke',handlers=(ipcMain as unknown as {_invokeHandlers:Map<string,(...args:unknown[])=>Promise<unknown>>})._invokeHandlers,original=handlers.get(channel)
  if(!original)throw Error('Missing actual file IPC handler')
  const requests:{operation:string;path:string}[]=[]
  ;(globalThis as unknown as {fileMemoryAudit:typeof requests}).fileMemoryAudit=requests
  ipcMain.removeHandler(channel);ipcMain.handle(channel,(...args:unknown[])=>{
   const operation=args[1],request=args[2] as {path?:unknown}|undefined
   if(typeof operation==='string'&&['browseDirectory','readBrowserFile','readFile','listDirectory'].includes(operation)&&typeof request?.path==='string')requests.push({operation,path:request.path})
   return original(...args)
  })
 })
 await page.evaluate(({key,root})=>localStorage.setItem(key,JSON.stringify({expanded:['',root,`${root}/bad\u0000expanded`],selected:`${root}/bad\u0000preview.csv`,directory:`${root}/bad\u0000directory`})),{key,root})
 await page.reload();await 进坞(page,'文件')
 const files=page.locator('.right-dock .files-view')
 await files.getByRole('button',{name:/^control-memory-proof\.csv/}).click()
 await expect(files.locator('.table-preview')).toContainText('CORRUPT_MEMORY_RECOVERED')
 const requests=await app.evaluate(()=>(globalThis as unknown as {fileMemoryAudit:{operation:string;path:string}[]}).fileMemoryAudit)
 const malformed=requests.filter(request=>/[\x00-\x1f]/.test(request.path))
 const unchanged=readFileSync(fixture,'utf8')===csv
 writeFileSync(info.outputPath('corrupt-file-memory-ipc.json'),JSON.stringify({memoryKey:key,requests,malformed,fixtureUnchanged:unchanged,actualHandlerResponsesUnmodified:true},null,2)+'\n')
 await page.screenshot({path:info.outputPath('corrupt-file-memory-recovered.png')})
 expect(unchanged).toBe(true);expect(requests.some(request=>request.operation==='browseDirectory')).toBe(true)
 expect(malformed).toEqual([])
})

test("POSIX 文件名中的反斜杠不会被改成目录分隔符", async ({ dawn }) => {
  test.skip(process.platform === "win32", "Windows does not permit literal backslashes in filenames")
  const { page, app, workspace } = dawn
  const directory = join(workspace, "folder\\name")
  mkdirSync(directory)
  writeFileSync(join(directory, "run\\final.csv"), "name,value\nliteral-backslash,7\n")
  await 进坞(page, "文件")
  const files = page.locator(".files-view")
  await files.getByRole("button", { name: "在此处浏览：folder\\name", exact: true }).click()
  await expect(files.locator('.files-breadcrumbs [aria-current="location"]')).toHaveText("folder\\name")
  await files.getByRole("button", { name: /^run\\final\.csv/ }).click()
  await expect(files.locator(".table-preview")).toContainText("literal-backslash")
  await files.getByRole("button", { name: "复制当前目录完整路径", exact: true }).click()
  await expect(files.getByRole("status")).toContainText("已复制绝对路径")
  expect(await app.evaluate(({ clipboard }) => clipboard.readText())).toBe(realpathSync(directory))
})

test("文件导航跨项目浏览、复制路径并保留会话工作目录", async ({ dawn }, testInfo) => {
  const { page, app, workspace, dir } = dawn
  const sibling = join(dir, "sibling")
  mkdirSync(join(workspace, "results"), { recursive: true })
  mkdirSync(sibling)
  writeFileSync(join(sibling, "兄弟目录报告.md"), "# 项目外报告\n\n外部文件可直接预览。\n\n![示例](plot.svg)\n")
  writeFileSync(join(sibling, "plot.svg"), '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120"><rect width="200" height="120" fill="#208475"/></svg>')
  await 在项目里开会话(page)
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setSize(1600, 1000))
  await 进坞(page, "文件")
  const files = page.locator(".files-view")
  await expect(files.locator('.files-breadcrumbs [aria-current="location"]')).toHaveText("workspace")
  await files.getByRole("button", { name: "在此处浏览：results", exact: true }).click()
  await expect(files.locator('.files-breadcrumbs [aria-current="location"]')).toHaveText("results")
  await files.getByRole("button", { name: "上一级", exact: true }).click()
  await expect(files.locator('.files-breadcrumbs [aria-current="location"]')).toHaveText("workspace")
  await files.getByRole("button", { name: "上一级", exact: true }).click()
  await files.getByRole("button", { name: "在此处浏览：sibling", exact: true }).click()
  await files.getByRole("button", { name: /^兄弟目录报告\.md/ }).click()
  await expect(files.locator(".file-preview h1")).toHaveText("项目外报告")
  const image = files.locator(".file-preview img")
  await expect(image).toBeVisible()
  await expect.poll(() => image.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  const copy = files.getByRole("button", { name: "复制当前目录完整路径", exact: true })
  await expect(copy).toHaveText("")
  await copy.hover()
  await expect(page.locator('.topbar-tooltip[data-scope="files-view"]')).toHaveText("复制路径")
  const toolbar = files.locator(".files-where")
  const height = await toolbar.evaluate(el => el.scrollHeight)
  await copy.click()
  await expect(files.getByRole("status")).toContainText("已复制绝对路径")
  await expect(copy).toHaveAttribute("data-tooltip", "已复制")
  expect(await toolbar.evaluate(el => el.scrollHeight)).toBe(height)
  const clipboard = await app.evaluate(({ clipboard }) => clipboard.readText())
  expect(clipboard.replace(/\\/g, "/")).toBe(realpathSync(sibling).replace(/\\/g, "/"))
  const guard = await page.evaluate(async () => {
    const projects = await window.dawn!.invoke("listProjects", {})
    const project = (projects.data as { projectId: string; workspace: string }[])[0]!
    const result = await window.dawn!.invoke("readFile", { projectId: project.projectId, path: "../sibling/兄弟目录报告.md" })
    return { workspace: project.workspace, rejected: !result.ok }
  })
  expect(guard.workspace).toBe(workspace)
  expect(guard.rejected).toBe(true)
  const expanded = files.getByRole("button", { name: "加宽", exact: true })
  if (await expanded.count()) await expanded.click()
  await expect(files.locator('.files-breadcrumbs [aria-current="location"]')).toHaveText("sibling")
  await page.screenshot({ path: testInfo.outputPath("navigation-light.png") })
  await page.evaluate(() => { document.documentElement.classList.add("dawn-dark") })
  await page.screenshot({ path: testInfo.outputPath("navigation-dark.png") })
  const shrink = files.getByRole("button", { name: "收窄", exact: true })
  if (await shrink.count()) await shrink.click()
  await expect(files.locator('.files-breadcrumbs [aria-current="location"]')).toHaveText("sibling")
  await files.getByRole("button", { name: "输入目录路径", exact: true }).click()
  const address = files.getByRole("textbox", { name: "跳到路径", exact: true })
  await address.fill(join(sibling, "missing-directory"))
  await address.press("Enter")
  await expect(files.getByRole("alert")).toContainText("missing-directory")
  await expect(files.locator('.files-breadcrumbs [aria-current="location"]')).toHaveText("sibling")
  await expect(files.locator(".file-preview h1")).toHaveText("项目外报告")
  await files.getByRole("button", { name: "后退", exact: true }).click()
  await expect(files.locator('.files-breadcrumbs [aria-current="location"]')).not.toHaveText("sibling")
  await files.getByRole("button", { name: "前进", exact: true }).click()
  await expect(files.locator('.files-breadcrumbs [aria-current="location"]')).toHaveText("sibling")
  await 进坞(page, "分析结果")
  await 进坞(page, "文件")
  await expect(files.locator('.files-breadcrumbs [aria-current="location"]')).toHaveText("sibling")
  await files.getByRole("button", { name: "回到项目", exact: true }).click()
  await expect(files.locator('.files-breadcrumbs [aria-current="location"]')).toHaveText("workspace")
})

test('canonical selections survive owner switches, suppress outside actions and remain usable in a short dock',async({dawn},info)=>{
 const{page,workspace,dir}=dawn,outside=join(dir,'outside-owner'),other=join(dir,'other-owner')
 mkdirSync(outside);mkdirSync(other);writeFileSync(join(outside,'report.md'),'# Canonical outside owner proof')
 writeFileSync(join(other,'second.md'),'# Other owner proof');symlinkSync(outside,join(workspace,'external-link'),'dir')
 await 在项目里开会话(page)
 const tasks=await call(page,'listTasks'),first=tasks.find((task:any)=>task.workspace===workspace)
 expect(first?.sessionId).toBeTruthy()
 await call(page,'renameSession',{sessionId:first.sessionId,title:'导航甲'})
 const providers=await call(page,'getProviders'),second=await call(page,'createTask',{agentId:providers.agents.find((agent:any)=>agent.kind==='native').agentId,workspace:other})
 await call(page,'renameSession',{sessionId:second.sessionId,title:'导航乙'})
 await page.reload()
 for(const project of await page.locator('.proj-list .proj-item').all())if(await project.locator('.proj-session-list').count()===0)await project.locator('.row').first().click()
 await page.getByRole('button',{name:/^导航甲(?: |$)/}).click();await 进坞(page,'文件')
 const files=page.locator('.right-dock .files-view')
 await files.getByRole('button',{name:'external-link',exact:true}).click()
 await files.getByRole('button',{name:/^report\.md/}).click()
 await expect(files.locator('.file-preview h1')).toHaveText('Canonical outside owner proof')
 await files.getByRole('button',{name:'文件操作：report.md',exact:true}).click()
 const menu=page.getByRole('menu',{name:'文件操作：report.md',exact:true})
 await expect(menu.getByRole('menuitem',{name:'删除',exact:true})).toHaveCount(0)
 await expect(menu.getByRole('menuitem',{name:'插进输入框',exact:true})).toHaveCount(0)
 await page.locator('.menu-scrim').click({position:{x:5,y:5}})
 await address(page,realpathSync(outside));await expect(files.locator('.files-breadcrumbs [aria-current="location"]')).toHaveText('outside-owner')
 await files.getByRole('button',{name:'展开阅读',exact:true}).click()
 await expect(files.locator('.file-tree-box')).toBeHidden()
 await page.getByRole('button',{name:/^导航乙(?: |$)/}).click()
 await expect(files.locator('.files-breadcrumbs [aria-current="location"]')).toHaveText('other-owner')
 await expect(files.locator('.file-preview h1')).toHaveCount(0)
 await expect(files.getByRole('button',{name:'还原',exact:true})).toHaveCount(0)
 await expect(files.locator('.file-tree-box')).toBeVisible()
 await page.getByRole('button',{name:/^导航甲(?: |$)/}).click()
 await expect(files.locator('.files-breadcrumbs [aria-current="location"]')).toHaveText('outside-owner')
 await expect(files.locator('.file-preview h1')).toHaveText('Canonical outside owner proof')
 await expect(files.getByRole('button',{name:'展开阅读',exact:true})).toBeVisible()
 await expect(files.getByRole('button',{name:'还原',exact:true})).toHaveCount(0)
 await expect(files.locator('.file-tree-box')).toBeVisible()
 await page.setViewportSize({width:1000,height:620})
 await files.getByRole('button',{name:'搜文件名',exact:true}).click()
 await files.getByRole('textbox',{name:'搜文件名',exact:true}).fill('report')
 await expect(files.getByRole('button',{name:/^report\.md/})).toBeVisible()
 const readGeometry=()=>files.evaluate(el=>{
  const panel=el.getBoundingClientRect(),node=el.querySelector<HTMLElement>('.file-tree')!,tree=node.getBoundingClientRect(),preview=el.querySelector('.file-preview')!.getBoundingClientRect(),css=getComputedStyle(node)
  const row=node.querySelector('.tree-row')?.getBoundingClientRect().height??24
  return{panel:{top:panel.top,bottom:panel.bottom},tree:{top:tree.top,bottom:tree.bottom,height:tree.height,content:node.clientHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom),row},preview:{top:preview.top,bottom:preview.bottom,height:preview.height}}
 })
 await expect.poll(async()=>{const g=await readGeometry();return g.tree.height>=24&&g.tree.content>=g.tree.row&&g.preview.height>=96&&g.preview.bottom<=g.panel.bottom+1}).toBe(true)
 const geometry=await readGeometry()
 expect(geometry.tree.height).toBeGreaterThanOrEqual(24);expect(geometry.tree.content).toBeGreaterThanOrEqual(geometry.tree.row);expect(geometry.preview.height).toBeGreaterThanOrEqual(96)
 expect(geometry.preview.bottom).toBeLessThanOrEqual(geometry.panel.bottom+1)
 writeFileSync(info.outputPath('canonical-owner-short-window.json'),JSON.stringify(geometry,null,2))
 await page.screenshot({path:info.outputPath('canonical-owner-short-window.png')})
})

test('real SSH browser navigates its isolated filesystem, previews remote files and retains origin on failure',async({dawn},info)=>{
 const ssh=await startLoopbackSsh()
 try{
  const remote=join(ssh.workspace,'remote-results');mkdirSync(remote);writeFileSync(join(remote,'remote-only.txt'),'REAL_SFTP_NAVIGATION_PROOF')
  const{page}=dawn,connection=await call(page,'saveConnection',{label:'文件导航隔离SSH',host:ssh.host,port:ssh.port,username:ssh.username,secret:ssh.password})
  const providers=await call(page,'getProviders'),task=await call(page,'createTask',{agentId:providers.agents.find((agent:any)=>agent.kind==='native').agentId,connectionId:connection.id})
  await call(page,'renameSession',{sessionId:task.sessionId,title:'导航远端'})
  await page.reload();await page.getByRole('region',{name:'服务器',exact:true}).getByRole('button',{name:/^导航远端(?: |$)/}).click()
  await 进坞(page,'文件');const files=page.locator('.right-dock .files-view')
  await expect(files.locator('.files-breadcrumbs [aria-current="location"]')).toHaveText(ssh.workspace.split('/').at(-1)!)
  await files.getByRole('button',{name:'在此处浏览：remote-results',exact:true}).click()
  await files.getByRole('button',{name:/^remote-only\.txt/}).click()
  await expect(files.locator('.file-preview')).toContainText('REAL_SFTP_NAVIGATION_PROOF')
  await files.getByRole('button',{name:'上一级',exact:true}).click()
  await expect(files.locator('.files-breadcrumbs [aria-current="location"]')).toHaveText(ssh.workspace.split('/').at(-1)!)
  await address(page,join(ssh.workspace,'missing-remote-directory'))
  await expect(files.getByRole('alert')).toContainText('missing-remote-directory')
  await expect(files.locator('.files-breadcrumbs [aria-current="location"]')).toHaveText(ssh.workspace.split('/').at(-1)!)
  await expect(files.locator('.file-preview')).toContainText('REAL_SFTP_NAVIGATION_PROOF')
  await page.screenshot({path:info.outputPath('real-sftp-navigation.png')})
 }finally{await ssh.close()}
})
