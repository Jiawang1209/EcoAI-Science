# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: upload-experience.spec.ts >> 多文件确认可取消，统一任务保留每个文件与源文件，窄窗亮暗可读
- Location: e2e/upload-experience.spec.ts:55:1

# Error details

```
TimeoutError: locator.click: Timeout 30000ms exceeded.
Call log:
  - waiting for locator('.files-view').getByRole('button', { name: '加宽', exact: true })

```

# Test source

```ts
  1   | import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs"
  2   | import { tmpdir } from "node:os"
  3   | import { join } from "node:path"
  4   | import { test, expect, 进坞 } from "./fixtures.js"
  5   | const input=mkdtempSync(join(tmpdir(),"dawn-upload-ui-"))
  6   | const textPayload="科研数据\n"
  7   | const binaryPayload=Buffer.from([0,1,128,255])
  8   | const paths=[join(input,"生态样本.txt"),join(input,"二进制.bin"),join(input,"progress.bin")]
  9   | test.use({dawnOptions:{fakeSsh:true,pickFiles:paths}})
  10  | test.beforeAll(()=>{writeFileSync(paths[0]!,textPayload);writeFileSync(paths[1]!,binaryPayload);writeFileSync(paths[2]!,Buffer.alloc(16*1024*1024,3))})
  11  | test.afterAll(()=>rmSync(input,{recursive:true,force:true}))
  12  | async function call(page:import("@playwright/test").Page,op:string,request:unknown={}) {return page.evaluate(async({op,request})=>{const r=await (window as any).dawn.invoke(op,request);if(!r.ok)throw new Error(JSON.stringify(r));return r.data},{op,request})}
  13  | async function setTransferExpanded(page:import("@playwright/test").Page,expanded:boolean) {
  14  |  const button=page.getByRole("button",{name:"传输任务",exact:true})
  15  |  if(await button.getAttribute("aria-expanded")!==String(expanded))await button.click()
  16  |  await expect(button).toHaveAttribute("aria-expanded",String(expanded))
  17  | }
  18  | async function expectTransferFooter(page:import("@playwright/test").Page,mode:"normal"|"wide"|"reading"|"closed"="normal") {
  19  |  const layout=await page.locator(".files-view").evaluate(el=>{
  20  |   const rect=(selector:string)=>{const r=el.querySelector(selector)?.getBoundingClientRect();return r ? {top:r.top,bottom:r.bottom,height:r.height,left:r.left,right:r.right} : undefined}
  21  |   return {panel:{bottom:el.getBoundingClientRect().bottom,height:el.clientHeight},tree:rect(".file-tree-box"),preview:rect(".file-preview"),footer:rect(".files-transfers")}
  22  |  })
  23  |  if(mode==="wide")expect(layout.tree!.right).toBeLessThanOrEqual(layout.preview!.left+1)
  24  |  if(mode==="normal")expect(layout.tree!.bottom).toBeLessThanOrEqual(layout.preview!.top+1)
  25  |  if(mode==="closed")expect(layout.tree!.bottom).toBeLessThanOrEqual(layout.footer!.top+1)
  26  |  else {
  27  |   expect(layout.preview!.bottom).toBeLessThanOrEqual(layout.footer!.top+1)
  28  |   expect(layout.preview!.height).toBeGreaterThan(60)
  29  |  }
  30  |  expect(Math.abs(layout.footer!.bottom-layout.panel.bottom)).toBeLessThanOrEqual(1)
  31  |  expect(layout.footer!.height).toBeLessThanOrEqual(layout.panel.height/2+1)
  32  |  const bars=await page.locator('.transfer-batches[aria-label] .transfer-scroll').evaluateAll(nodes=>nodes.map(el=>{
  33  |   const bar=el.querySelector('.transfer-job > .transfer-progress')?.getBoundingClientRect(),viewport=el.getBoundingClientRect()
  34  |   return bar ? {height:bar.height,visible:Math.max(0,Math.min(bar.bottom,viewport.bottom)-Math.max(bar.top,viewport.top)),scrollTop:el.scrollTop} : undefined
  35  |  }))
  36  |  const summaryHeight=await page.getByRole('progressbar',{name:'总体传输进度',exact:true}).evaluate(el=>el.getBoundingClientRect().height)
  37  |  for(const bar of bars)if(bar&&bar.scrollTop===0){
  38  |   expect(bar.height,'总进度与任务进度同粗细').toBeCloseTo(summaryHeight,1)
  39  |   expect(bar.visible,'展开后首条任务进度线完整可见').toBeCloseTo(bar.height,1)
  40  |  }
  41  | }
  42  | async function expectAlignedColumns(job:import("@playwright/test").Locator) {
  43  |  const columns=await job.locator(".transfer-entry-line").evaluateAll(rows=>rows.map(row=>
  44  |   [".transfer-entry-name", ".transfer-file-meter progress", ".transfer-file-meter span", ".transfer-entry-bytes", ".transfer-state"].map(selector=>{
  45  |    const rect=row.querySelector(selector)!.getBoundingClientRect()
  46  |    return {x:rect.x,right:rect.right,width:rect.width}
  47  |   })))
  48  |  for(let column=0;column<columns[0]!.length;column++) {
  49  |   const visible=columns.map(row=>row[column]!).filter(cell=>cell.width>0)
  50  |   if(!visible.length)continue
  51  |   expect(Math.max(...visible.map(cell=>cell.x))-Math.min(...visible.map(cell=>cell.x)),`column ${column} left edges`).toBeLessThanOrEqual(1)
  52  |   expect(Math.max(...visible.map(cell=>cell.right))-Math.min(...visible.map(cell=>cell.right)),`column ${column} right edges`).toBeLessThanOrEqual(1)
  53  |  }
  54  | }
  55  | test("多文件确认可取消，统一任务保留每个文件与源文件，窄窗亮暗可读",async({dawn},info)=>{
  56  |  const {page}=dawn
  57  |  const head=page.getByRole("button",{name:/^服务器/});if(await head.getAttribute("aria-expanded")!=="true")await head.click()
  58  |  await page.getByRole("button",{name:/添加服务器/}).click();await page.locator("#conn-host").fill("fake.example");await page.locator("#conn-user").fill("dawn");await page.locator("#conn-label").fill("上传体验演示");await page.locator("#conn-secret").fill("dawn");await page.getByRole("button",{name:"保存并连接",exact:true}).click()
  59  |  await expect(page.getByRole("dialog",{name:"添加服务器",exact:true})).toHaveCount(0)
  60  |  await page.locator(".remote-row").first().getByRole("button",{name:"新建远端任务",exact:true}).click();await 进坞(page,"文件")
  61  |  const choose=async()=>{await page.locator(".files-view").getByRole("button",{name:"上传",exact:true}).click();await page.getByRole("menuitem",{name:"上传文件",exact:true}).click()}
  62  |  await choose();const dialog=page.getByRole("dialog",{name:"上传到服务器",exact:true});await expect(dialog).toContainText("已选择 3 个文件");await expect(dialog).toContainText("/home/dawn");await expect(dialog).toContainText("上传是复制")
  63  |  await page.screenshot({path:info.outputPath("upload-confirmation-light.png")})
  64  |  await dialog.getByRole("button",{name:"取消",exact:true}).click();expect(await call(page,"listTransferBatches")).toHaveLength(0)
  65  |  expect(await page.locator(".files-transfers").evaluate(el=>el.getBoundingClientRect().height)).toBe(0)
  66  |  await dawn.app.evaluate(()=>{process.env.DAWN_FAKE_SSH_TRANSFER_DELAY_MS="20"})
  67  |  await choose();await dialog.getByRole("button",{name:"开始上传",exact:true}).click()
  68  |  const totalProgress=page.getByRole("progressbar",{name:"总体传输进度",exact:true})
  69  |  await expect.poll(async()=>Number(await totalProgress.getAttribute("aria-valuenow"))).toBeGreaterThan(0)
  70  |  expect(Number(await totalProgress.getAttribute("aria-valuenow"))).toBeLessThan(100)
  71  |  await page.screenshot({path:info.outputPath("upload-in-progress.png")})
  72  |  await 进坞(page,"笔记本");await expect.poll(async()=>(await call(page,"listTransferBatches"))[0]?.state).toBe("completed");await 进坞(page,"文件")
  73  |  await page.locator(".file-tree").getByRole("button",{name:/^生态样本.txt/}).click();await expect(page.locator(".file-preview")).toContainText("科研数据")
  74  |  await expectTransferFooter(page)
  75  |  await page.getByRole("button",{name:"传输任务",exact:true}).click();const job=page.locator(".transfer-job").first();await job.getByRole("button").first().click();await expect(job.locator(".transfer-entry-line")).toHaveCount(3)
  76  |  await expectTransferFooter(page)
  77  |  expect(await page.locator(".transfer-scroll").evaluate(el=>el.scrollHeight>el.clientHeight)).toBe(true)
  78  |  await expect(job.getByRole("progressbar",{name:"文件进度：生态样本.txt",exact:true})).toHaveAttribute("value","100")
  79  |  const batch=(await call(page,"listTransferBatches"))[0];expect(batch.target).toBe("/home/dawn");expect(batch.counts.completedFiles).toBe(3)
  80  |  const content=await call(page,"readFile",{connectionId:batch.connectionId,path:"/home/dawn/生态样本.txt"});expect(content.text).toBe(textPayload)
  81  |  const downloaded=await call(page,"startDownload",{connectionId:batch.connectionId,path:"/home/dawn/二进制.bin"});await expect.poll(async()=>(await call(page,"transferStatus",{transferId:downloaded.transferId})).state).toBe("done");expect(readFileSync(downloaded.target)).toEqual(binaryPayload);expect(readFileSync(paths[0]!,"utf8")).toBe(textPayload)
  82  |  const heights=await job.locator(".transfer-entry-line").evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().height));expect(heights.every(n=>n<=36)).toBe(true)
  83  |  await expectAlignedColumns(job)
  84  |  await job.getByRole("button",{name:"仅异常",exact:true}).click();await expect(job).toContainText("没有需要处理的文件");await job.getByRole("button",{name:"完整列表",exact:true}).click()
  85  |  await page.screenshot({path:info.outputPath("upload-tasks-light.png")})
  86  |  const fullBounds=await dawn.app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]!.getBounds())
  87  |  await dawn.app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]!.setSize(1100,720))
  88  |  await page.locator(".files-view").evaluate(async()=>{await new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))})
  89  |  await expectTransferFooter(page)
  90  |  await dawn.app.evaluate(({BrowserWindow},bounds)=>BrowserWindow.getAllWindows()[0]!.setBounds(bounds),fullBounds)
> 91  |  await page.locator(".files-view").getByRole("button",{name:"加宽",exact:true}).click();await expect(page.locator(".files-view")).toHaveClass(/files-wide/)
      |                                                                               ^ TimeoutError: locator.click: Timeout 30000ms exceeded.
  92  |  await expectTransferFooter(page,"wide")
  93  |  await page.locator(".file-preview").getByRole("button",{name:"展开阅读",exact:true}).click();await expect(page.locator(".file-tree-box")).toBeHidden();await expectTransferFooter(page,"reading")
  94  |  await page.locator(".file-preview").getByRole("button",{name:"收起预览",exact:true}).click();await expect(page.locator(".file-preview")).toHaveCount(0);await expectTransferFooter(page,"closed")
  95  |  await page.locator(".file-tree").getByRole("button",{name:/^生态样本.txt/}).click();await expect(page.locator(".file-preview")).toContainText("科研数据");await expectTransferFooter(page,"wide")
  96  |  await page.locator(".files-view").getByRole("button",{name:"收窄",exact:true}).click();await expect(page.locator(".files-view")).not.toHaveClass(/files-wide/);await expectTransferFooter(page)
  97  |  await dawn.app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]!.setSize(900,720));await page.evaluate(()=>{document.documentElement.classList.remove("dawn-light");document.documentElement.classList.add("dawn-dark")});await setTransferExpanded(page,false)
  98  |  await expect.poll(async()=>page.locator(".transfer-batches").evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true)
  99  |  expect(await page.locator(".transfer-batches").evaluate(el=>el.getBoundingClientRect().height)).toBeLessThan(90)
  100 |  await page.screenshot({path:info.outputPath("upload-summary-narrow.png")})
  101 |  await setTransferExpanded(page,true)
  102 |  if(await job.getByRole("button").first().getAttribute("aria-expanded")!=="true")await job.getByRole("button").first().click()
  103 |  await expect(job.locator(".transfer-entry-line")).toHaveCount(3)
  104 |  await expectAlignedColumns(job)
  105 |  expect(await job.locator(".transfer-entry-line").evaluateAll(rows=>rows.every(row=>row.scrollWidth<=row.clientWidth+1))).toBe(true)
  106 |  await page.getByRole("button",{name:"传输任务",exact:true}).click()
  107 |  await page.getByRole("button",{name:"收起侧边栏",exact:true}).click();
  108 |  await page.locator(".body").evaluate(async el=>{await Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{})));await new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))})
  109 |  await page.getByRole("button",{name:"传输任务",exact:true}).click();await expect(job.locator(".transfer-entry-line")).toHaveCount(3)
  110 |  await expectAlignedColumns(job)
  111 |  await expectTransferFooter(page)
  112 |  await dawn.app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]!.setSize(1000,620))
  113 |  await expect.poll(async()=>page.locator(".files-view").evaluate(el=>{
  114 |   const footer=el.querySelector(".files-transfers")!.getBoundingClientRect(),preview=el.querySelector(".file-preview")!.getBoundingClientRect()
  115 |   return Math.abs(footer.bottom-el.getBoundingClientRect().bottom)<=1&&footer.height<=el.clientHeight/2+1&&preview.height>60
  116 |  })).toBe(true)
  117 |  await page.screenshot({path:info.outputPath("upload-tasks-dark-narrow.png")});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  118 |  const rootUpload=await call(page,"startFileUploadBatch",{connectionId:batch.connectionId,sources:[paths[0]],targetParent:"/"})
  119 |  await expect.poll(async()=>(await call(page,"getTransferBatch",{batchId:rootUpload.id})).batch.state).toBe("completed")
  120 |  expect((await call(page,"readFile",{connectionId:batch.connectionId,path:"/生态样本.txt"})).text).toBe(textPayload)
  121 |  expect(readFileSync(paths[0]!,"utf8")).toBe(textPayload)
  122 | })
  123 | 
```