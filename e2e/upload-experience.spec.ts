import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test, expect, 进坞 } from "./fixtures.js"
import { PDFDocument } from 'pdf-lib'
const input=mkdtempSync(join(tmpdir(),"dawn-upload-ui-"))
const textPayload="科研数据\n"
const binaryPayload=Buffer.from([0,1,128,255])
const paths=[join(input,"生态样本.txt"),join(input,"二进制.bin"),join(input,"progress.bin")]
test.use({dawnOptions:{fakeSsh:true,pickFiles:paths}})
test.beforeAll(()=>{writeFileSync(paths[0]!,textPayload);writeFileSync(paths[1]!,binaryPayload);writeFileSync(paths[2]!,Buffer.alloc(16*1024*1024,3))})
test.afterAll(()=>rmSync(input,{recursive:true,force:true}))
async function call(page:import("@playwright/test").Page,op:string,request:unknown={}) {return page.evaluate(async({op,request})=>{const r=await (window as any).dawn.invoke(op,request);if(!r.ok)throw new Error(JSON.stringify(r));return r.data},{op,request})}
async function setTransferExpanded(page:import("@playwright/test").Page,expanded:boolean) {
 const button=page.getByRole("button",{name:"传输任务",exact:true})
 if(await button.getAttribute("aria-expanded")!==String(expanded))await button.click()
 await expect(button).toHaveAttribute("aria-expanded",String(expanded))
}
async function expectTransferFooter(page:import("@playwright/test").Page,mode:"normal"|"wide"|"reading"|"closed"="normal") {
 const layout=await page.locator(".files-view").evaluate(el=>{
  const rect=(selector:string)=>{const r=el.querySelector(selector)?.getBoundingClientRect();return r ? {top:r.top,bottom:r.bottom,height:r.height,left:r.left,right:r.right} : undefined}
  return {panel:{bottom:el.getBoundingClientRect().bottom,height:el.clientHeight},tree:rect(".file-tree-box"),preview:rect(".file-preview"),footer:rect(".files-transfers")}
 })
 if(mode==="wide")expect(layout.tree!.right).toBeLessThanOrEqual(layout.preview!.left+1)
 if(mode==="normal")expect(layout.tree!.bottom).toBeLessThanOrEqual(layout.preview!.top+1)
 if(mode==="closed")expect(layout.tree!.bottom).toBeLessThanOrEqual(layout.footer!.top+1)
 else {
  expect(layout.preview!.bottom).toBeLessThanOrEqual(layout.footer!.top+1)
  expect(layout.preview!.height).toBeGreaterThan(60)
 }
 expect(Math.abs(layout.footer!.bottom-layout.panel.bottom)).toBeLessThanOrEqual(1)
 expect(layout.footer!.height).toBeLessThanOrEqual(layout.panel.height/2+1)
 const bars=await page.locator('.transfer-batches[aria-label] .transfer-scroll').evaluateAll(nodes=>nodes.map(el=>{
  const bar=el.querySelector('.transfer-job > .transfer-progress')?.getBoundingClientRect(),viewport=el.getBoundingClientRect()
  return bar ? {height:bar.height,visible:Math.max(0,Math.min(bar.bottom,viewport.bottom)-Math.max(bar.top,viewport.top)),scrollTop:el.scrollTop} : undefined
 }))
 const summaryHeight=await page.getByRole('progressbar',{name:'总体传输进度',exact:true}).evaluate(el=>el.getBoundingClientRect().height)
 for(const bar of bars)if(bar&&bar.scrollTop===0){
  expect(bar.height,'总进度与任务进度同粗细').toBeCloseTo(summaryHeight,1)
  expect(bar.visible,'展开后首条任务进度线完整可见').toBeCloseTo(bar.height,1)
 }
}
async function expectAlignedColumns(job:import("@playwright/test").Locator) {
 const columns=await job.locator(".transfer-entry-line").evaluateAll(rows=>rows.map(row=>
  [".transfer-entry-name", ".transfer-file-meter progress", ".transfer-file-meter span", ".transfer-entry-bytes", ".transfer-state"].map(selector=>{
   const rect=row.querySelector(selector)!.getBoundingClientRect()
   return {x:rect.x,right:rect.right,width:rect.width}
  })))
 for(let column=0;column<columns[0]!.length;column++) {
  const visible=columns.map(row=>row[column]!).filter(cell=>cell.width>0)
  if(!visible.length)continue
  expect(Math.max(...visible.map(cell=>cell.x))-Math.min(...visible.map(cell=>cell.x)),`column ${column} left edges`).toBeLessThanOrEqual(1)
  expect(Math.max(...visible.map(cell=>cell.right))-Math.min(...visible.map(cell=>cell.right)),`column ${column} right edges`).toBeLessThanOrEqual(1)
 }
}
test("多文件确认可取消，统一任务保留每个文件与源文件，窄窗亮暗可读",async({dawn},info)=>{
 const {page}=dawn
 const head=page.getByRole("button",{name:/^服务器/});if(await head.getAttribute("aria-expanded")!=="true")await head.click()
 await page.getByRole("button",{name:/添加服务器/}).click();await page.locator("#conn-host").fill("fake.example");await page.locator("#conn-user").fill("dawn");await page.locator("#conn-label").fill("上传体验演示");await page.locator("#conn-secret").fill("dawn");await page.getByRole("button",{name:"保存并连接",exact:true}).click()
 await expect(page.getByRole("dialog",{name:"添加服务器",exact:true})).toHaveCount(0)
 await page.locator(".remote-row").first().getByRole("button",{name:"新建远端任务",exact:true}).click()
 await page.getByRole("button", { name: "开始对话", exact: true }).click();await 进坞(page,"文件")
 const choose=async()=>{await page.locator(".files-view").getByRole("button",{name:"上传",exact:true}).click();await page.getByRole("menuitem",{name:"上传文件",exact:true}).click()}
 await choose();const dialog=page.getByRole("dialog",{name:"上传到服务器",exact:true});await expect(dialog).toContainText("已选择 3 个文件");await expect(dialog).toContainText("/home/dawn");await expect(dialog).toContainText("上传是复制")
 await page.screenshot({path:info.outputPath("upload-confirmation-light.png")})
 await dialog.getByRole("button",{name:"取消",exact:true}).click();expect(await call(page,"listTransferBatches")).toHaveLength(0)
 expect(await page.locator(".files-transfers").evaluate(el=>el.getBoundingClientRect().height)).toBe(0)
 await dawn.app.evaluate(()=>{process.env.DAWN_FAKE_SSH_TRANSFER_DELAY_MS="20"})
 await choose();await dialog.getByRole("button",{name:"开始上传",exact:true}).click()
 const totalProgress=page.getByRole("progressbar",{name:"总体传输进度",exact:true})
 await expect.poll(async()=>Number(await totalProgress.getAttribute("aria-valuenow"))).toBeGreaterThan(0)
 expect(Number(await totalProgress.getAttribute("aria-valuenow"))).toBeLessThan(100)
 await expect(page.locator(".transfer-timing")).toHaveText(/上传速度 [\d.]+ [KM]iB\/s.*预计剩余 \d+ 秒/)
 await page.screenshot({path:info.outputPath("upload-in-progress.png")})
 await 进坞(page,"笔记本");await expect.poll(async()=>(await call(page,"listTransferBatches"))[0]?.state).toBe("completed");await 进坞(page,"文件")
 await page.locator(".file-tree").getByRole("button",{name:/^生态样本.txt/}).click();await expect(page.locator(".file-preview")).toContainText("科研数据")
 await expectTransferFooter(page)
 await page.getByRole("button",{name:"传输任务",exact:true}).click();const job=page.locator(".transfer-job").first();await job.getByRole("button").first().click();await expect(job.locator(".transfer-entry-line")).toHaveCount(3)
 await expectTransferFooter(page)
 expect(await page.locator(".transfer-scroll").evaluate(el=>el.scrollHeight>el.clientHeight)).toBe(true)
 await expect(job.getByRole("progressbar",{name:"文件进度：生态样本.txt",exact:true})).toHaveAttribute("value","100")
 const batch=(await call(page,"listTransferBatches"))[0];expect(batch.target).toBe("/home/dawn");expect(batch.counts.completedFiles).toBe(3)
 const content=await call(page,"readFile",{connectionId:batch.connectionId,path:"/home/dawn/生态样本.txt"});expect(content.text).toBe(textPayload)
 const downloaded=await call(page,"startDownload",{connectionId:batch.connectionId,path:"/home/dawn/二进制.bin"});await expect.poll(async()=>(await call(page,"transferStatus",{transferId:downloaded.transferId})).state).toBe("done");expect(readFileSync(downloaded.target)).toEqual(binaryPayload);expect(readFileSync(paths[0]!,"utf8")).toBe(textPayload)
 const heights=await job.locator(".transfer-entry-line").evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().height));expect(heights.every(n=>n<=36)).toBe(true)
 await expectAlignedColumns(job)
 await job.getByRole("button",{name:"仅异常",exact:true}).click();await expect(job).toContainText("没有需要处理的文件");await job.getByRole("button",{name:"完整列表",exact:true}).click()
 await page.screenshot({path:info.outputPath("upload-tasks-light.png")})
 const fullBounds=await dawn.app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]!.getBounds())
 await dawn.app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]!.setSize(1100,720))
 await page.locator(".files-view").evaluate(async()=>{await new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))})
 await expectTransferFooter(page)
 // 加宽是有空间时才提供的动作；默认窄窗口可能已经达到坞宽上限。
 await dawn.app.evaluate(({BrowserWindow},bounds)=>BrowserWindow.getAllWindows()[0]!.setBounds({...bounds,width:Math.max(1400,bounds.width)}),fullBounds)
 await page.locator(".files-view").getByRole("button",{name:"加宽",exact:true}).click();await expect(page.locator(".files-view")).toHaveClass(/files-wide/)
 await expectTransferFooter(page,"wide")
 await page.locator(".file-preview").getByRole("button",{name:"展开阅读",exact:true}).click();await expect(page.locator(".file-tree-box")).toBeHidden();await expectTransferFooter(page,"reading")
 await page.locator(".file-preview").getByRole("button",{name:"收起预览",exact:true}).click();await expect(page.locator(".file-preview")).toHaveCount(0);await expectTransferFooter(page,"closed")
 await page.locator(".file-tree").getByRole("button",{name:/^生态样本.txt/}).click();await expect(page.locator(".file-preview")).toContainText("科研数据");await expectTransferFooter(page,"wide")
 await page.locator(".files-view").getByRole("button",{name:"收窄",exact:true}).click();await expect(page.locator(".files-view")).not.toHaveClass(/files-wide/);await expectTransferFooter(page)
 await dawn.app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]!.setSize(900,720));await page.evaluate(()=>{document.documentElement.classList.remove("dawn-light");document.documentElement.classList.add("dawn-dark")});await setTransferExpanded(page,false)
 await expect.poll(async()=>page.locator(".transfer-batches").evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true)
 expect(await page.locator(".transfer-batches").evaluate(el=>el.getBoundingClientRect().height)).toBeLessThan(90)
 await page.screenshot({path:info.outputPath("upload-summary-narrow.png")})
 await dawn.app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]!.setSize(900,620))
 // The scrolling address bar can make a collapsed summary fit without tight mode.
 // Assert actual reachability; a pixel-rounded internal mode is not a visibility contract.
 await expect.poll(()=>page.locator('.files-transfers').evaluate(el=>{
  const button=el.querySelector('.transfer-summary button')??el.querySelector('button')
  if(!button)return false
  const b=button.getBoundingClientRect(),f=el.getBoundingClientRect()
  return b.height>0&&b.top>=f.top-1&&b.bottom<=f.bottom+1
 })).toBe(true)
 await page.getByRole('button',{name:'传输任务',exact:true}).click({trial:true})
 await setTransferExpanded(page,true)
 await expect.poll(()=>page.locator('.files-transfers').evaluate(el=>{
  const details=el.querySelector<HTMLElement>('.transfer-scroll')
  const outerOverflow=el.scrollHeight>el.clientHeight+1
  const innerOverflow=!!details&&details.scrollHeight>details.clientHeight+1
  const innerScrollable=!!details&&['auto','scroll'].includes(getComputedStyle(details).overflowY)
  return !!details&&details.clientHeight>0&&(outerOverflow
    ? el.getAttribute('data-tight')==='true'&&getComputedStyle(el).overflowY==='auto'
    : !innerOverflow||innerScrollable)
 })).toBe(true)
 if(await job.getByRole("button").first().getAttribute("aria-expanded")!=="true")await job.getByRole("button").first().click()
 await expect(job.locator(".transfer-entry-line")).toHaveCount(3)
 await expectAlignedColumns(job)
 expect(await job.locator(".transfer-entry-line").evaluateAll(rows=>rows.every(row=>row.scrollWidth<=row.clientWidth+1))).toBe(true)
 const firstProgress=job.locator(':scope > .transfer-progress')
 await firstProgress.scrollIntoViewIfNeeded()
 const progressVisibility=await firstProgress.evaluate(el=>{
  const bar=el.getBoundingClientRect(),details=el.closest('.transfer-scroll')!.getBoundingClientRect(),footer=el.closest('.files-transfers')!.getBoundingClientRect()
  return{height:bar.height,visible:Math.max(0,Math.min(bar.bottom,details.bottom,footer.bottom)-Math.max(bar.top,details.top,footer.top))}
 })
 expect(progressVisibility.height).toBeGreaterThan(0)
 expect(progressVisibility.visible,'任务进度可通过实际滚动完整显示').toBeCloseTo(progressVisibility.height,1)
 writeFileSync(info.outputPath('short-transfer-progress.json'),JSON.stringify(progressVisibility,null,2))
 await page.screenshot({path:info.outputPath("upload-tasks-dark-tight.png")})
 await page.getByRole("button",{name:"传输任务",exact:true}).click()
 await page.getByRole("button",{name:"收起侧边栏",exact:true}).click();
 await page.locator(".body").evaluate(async el=>{await Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{})));await new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))})
 await page.getByRole("button",{name:"传输任务",exact:true}).click();await expect(job.locator(".transfer-entry-line")).toHaveCount(3)
 await expectAlignedColumns(job)
 await expectTransferFooter(page)
 await dawn.app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]!.setSize(1000,620))
 await expect.poll(async()=>page.locator(".files-view").evaluate(el=>{
  const footer=el.querySelector(".files-transfers")!.getBoundingClientRect(),preview=el.querySelector(".file-preview")!.getBoundingClientRect()
  return Math.abs(footer.bottom-el.getBoundingClientRect().bottom)<=1&&footer.height<=el.clientHeight/2+1&&preview.height>60
 })).toBe(true)
 await page.screenshot({path:info.outputPath("upload-tasks-dark-narrow.png")});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 const rootUpload=await call(page,"startFileUploadBatch",{connectionId:batch.connectionId,sources:[paths[0]],targetParent:"/"})
 await expect.poll(async()=>(await call(page,"getTransferBatch",{batchId:rootUpload.id})).batch.state).toBe("completed")
 expect((await call(page,"readFile",{connectionId:batch.connectionId,path:"/生态样本.txt"})).text).toBe(textPayload)
 expect(readFileSync(paths[0]!,"utf8")).toBe(textPayload)
})

test('短窗 PDF 与展开传输共存时保留可读页面、完整目录行及可达进度和工具',async({dawn},info)=>{
 const {page,app}=dawn,pdf=await PDFDocument.create(),source=join(input,'预算报告.pdf')
 pdf.addPage([595,842]);writeFileSync(source,await pdf.save())
 await page.evaluate(()=>localStorage.setItem('dawn.global.file-tree-height','600'));await page.reload()
 const head=page.getByRole('button',{name:/^服务器/});if(await head.getAttribute('aria-expanded')!=='true')await head.click()
 await page.getByRole('button',{name:/添加服务器/}).click();await page.locator('#conn-host').fill('fake.example');await page.locator('#conn-user').fill('dawn');await page.locator('#conn-label').fill('PDF空间预算');await page.locator('#conn-secret').fill('dawn');await page.getByRole('button',{name:'保存并连接',exact:true}).click()
 await expect(page.getByRole('dialog',{name:'添加服务器',exact:true})).toHaveCount(0)
 await page.locator('.remote-row').first().getByRole('button',{name:'新建远端任务',exact:true}).click();await page.getByRole('button',{name:'开始对话',exact:true}).click();await expect(page.locator('.conv-remote')).toBeVisible();await 进坞(page,'文件')
 const connections=await call(page,'listConnections'),connection=connections.find((value:any)=>value.label==='PDF空间预算')
 expect(connection?.id).toBeTruthy()
 const batch=await call(page,'startFileUploadBatch',{connectionId:connection.id,sources:[source],targetParent:'/home/dawn'})
 await expect.poll(async()=>(await call(page,'getTransferBatch',{batchId:batch.id})).batch.state).toBe('completed')
 await page.locator('.file-tree').getByRole('button',{name:/^预算报告\.pdf/}).click()
 await setTransferExpanded(page,true)
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]!.setSize(1280,650))
 await page.evaluate(()=>{document.documentElement.classList.remove('dawn-light');document.documentElement.classList.add('dawn-dark')})
 const files=page.locator('.files-view'),canvas=files.locator('.pdf-page > canvas[role="img"][data-page]')
 await expect(canvas).toHaveAttribute('data-rendered','true')
 const geometry=()=>files.evaluate(el=>{
  const preview=el.querySelector('.file-preview')!.getBoundingClientRect(),viewport=el.querySelector<HTMLElement>('.pdf-reader-viewport')!,canvas=el.querySelector('.pdf-page > canvas[role="img"][data-page]')!.getBoundingClientRect()
  const tree=el.querySelector<HTMLElement>('.file-tree')!,css=getComputedStyle(tree),toolbar=el.querySelector<HTMLElement>('.files-where')!
  const box=(node:Element)=>{
   const element=node as HTMLElement,style=getComputedStyle(element)
   return{tag:element.tagName,class:element.className,rect:element.getBoundingClientRect().toJSON(),clientHeight:element.clientHeight,scrollHeight:element.scrollHeight,style:Object.fromEntries(['display','position','visibility','boxSizing','height','minHeight','maxHeight','marginTop','marginBottom','paddingTop','paddingBottom','borderTopWidth','borderBottomWidth','rowGap','gridTemplateRows','overflowY'].map(key=>[key,style[key as keyof CSSStyleDeclaration]]))}
  }
  const ancestors=[]
  for(let node:HTMLElement|null=viewport;node&&node!==el;node=node.parentElement)ancestors.push(box(node))
  return{canvas:canvas.height,viewport:viewport.clientHeight,treeContent:tree.clientHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom),row:tree.querySelector('.tree-row')!.getBoundingClientRect().height,inside:canvas.top>=preview.top&&canvas.bottom<=preview.bottom+1,toolbarHeight:toolbar.clientHeight,toolbarContent:toolbar.scrollHeight,toolbarOverflow:getComputedStyle(toolbar).overflowY,
   allocation:{root:box(el),inline:el.getAttribute('style'),children:[...el.children].map(box),pdfAncestors:ancestors,pdfChrome:[...el.querySelectorAll('.pdf-file-preview > .visual-preview-head, .pdf-reader > .pdf-reader-toolbar, .pdf-reader > .pdf-search, .pdf-reader > .pdf-reading-status')].map(box),transfer:[...el.querySelectorAll('.files-transfers > .xfer, .files-transfers > .xfer > *, .transfer-job > .transfer-progress')].map(box)}}
 })
 try {
  await expect.poll(async()=>{const value=await geometry();return value.canvas>=80&&value.viewport>=120&&value.treeContent>=value.row&&value.inside}).toBe(true)
 } finally {
  writeFileSync(info.outputPath('pdf-transfer-short-geometry.json'),JSON.stringify(await geometry(),null,2))
 }
 const measured=await geometry();expect(measured.toolbarOverflow).toBe('auto')
 expect(measured.toolbarHeight).toBeGreaterThan(0)
 const refresh=files.getByRole('button',{name:'刷新当前文件夹和文件内容',exact:true});await refresh.scrollIntoViewIfNeeded();await refresh.click({trial:true})
 const summary=page.getByRole('button',{name:'传输任务',exact:true});await summary.scrollIntoViewIfNeeded();await summary.click({trial:true})
 const progress=files.locator('.transfer-job > .transfer-progress').first();await progress.scrollIntoViewIfNeeded()
 const meter=await progress.evaluate(el=>{const bar=el.getBoundingClientRect(),footer=el.closest('.files-transfers')!.getBoundingClientRect(),details=el.closest('.transfer-scroll')!.getBoundingClientRect();return{height:bar.height,visible:Math.max(0,Math.min(bar.bottom,footer.bottom,details.bottom)-Math.max(bar.top,footer.top,details.top))}})
 expect(meter.height).toBeGreaterThan(0);expect(meter.visible).toBeCloseTo(meter.height,1)
 expect(await page.evaluate(()=>localStorage.getItem('dawn.global.file-tree-height'))).toBe('600')
 writeFileSync(info.outputPath('pdf-transfer-short-budget.json'),JSON.stringify({geometry:measured,meter},null,2))
 await page.screenshot({path:info.outputPath('pdf-transfer-short-budget.png')})
})
