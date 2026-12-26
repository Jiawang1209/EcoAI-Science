import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync,mkdtempSync,rmSync,readFileSync,readdirSync,existsSync,copyFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import Database from 'better-sqlite3'
import {PDFDocument,rgb} from 'pdf-lib'
import type {Page} from '@playwright/test'
import {test,expect,在项目里开会话,进坞} from './fixtures.js'
import {pdfOption} from './pdf-actions.js'
const root=mkdtempSync(join(tmpdir(),'dawn-bibliography-fixture-')),importPath=join(root,'zotero.sqlite')
test.use({dawnOptions:{pickFiles:[importPath]}})
test.afterAll(()=>rmSync(root,{recursive:true,force:true}))
async function seed(workspace:string){const doc=await PDFDocument.create(),page=doc.addPage([480,640]);page.drawText('Plant methods',{x:30,y:590,size:20});page.drawText('Auxin regulates plant roots.',{x:30,y:550,size:12});page.drawRectangle({x:45,y:280,width:170,height:150,color:rgb(.15,.55,.7)});page.drawText('Figure 1. Vector response plot',{x:35,y:255,size:10});const image=await doc.embedPng(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGMQPeEAAAITAR7Bhb0bAAAAAElFTkSuQmCC','base64'));page.drawImage(image,{x:280,y:300,width:140,height:130});page.drawText('Figure 2. Raster observation',{x:270,y:270,size:10});doc.addPage([480,640]).drawText('Second page discussion',{x:30,y:550,size:14});const bytes=await doc.save();writeFileSync(join(workspace,'advanced.pdf'),bytes);return bytes}
async function open(page:Page){await 在项目里开会话(page);await 进坞(page,'文件');await page.getByRole('button',{name:'刷新当前文件夹和文件内容',exact:true}).click();await page.getByText('advanced.pdf',{exact:true}).click();await expect(page.locator('.pdf-page canvas').first()).toHaveAttribute('data-rendered','true');await page.getByRole('button',{name:'展开 PDF 阅读',exact:true}).click()}
async function createLibrary(page:Page,name:string){await page.getByRole('textbox',{name:'文献库名称',exact:true}).fill(name);await page.getByRole('button',{name:'建立文献库',exact:true}).click();await expect(page.getByRole('combobox',{name:'当前文献库',exact:true}).locator('option:checked')).toContainText(name)}
test('chapter navigation keeps the current paper draft without saving or leaking it to another copy', async ({dawn}) => {
 const {page,workspace}=dawn
 await seed(workspace)
 await open(page)
 const notes=page.getByRole('textbox',{name:'题录笔记',exact:true})
 const summary=page.locator('.literature-metadata summary')
 const addPaper=async()=>{
  await page.getByRole('button',{name:'将此 PDF 纳入所选库',exact:true}).click()
  await expect(summary).toHaveCount(1)
  await summary.click()
 }
 await pdfOption(page,'文献库管理')
 await createLibrary(page,'Plant library')
 const library=page.getByRole('combobox',{name:'当前文献库',exact:true})
 const first=await library.inputValue()
 await addPaper()
 await notes.fill('待核对样本分组')
 await page.getByRole('button',{name:'文献章节',exact:true}).click()
 await expect(page.getByRole('button',{name:'关闭阅读导航'})).toBeVisible()
 await expect(notes).toHaveCount(0)
 await pdfOption(page,'文献库管理')
 await summary.click()
 await expect(notes).toHaveValue('待核对样本分组')
 await createLibrary(page,'Independent library')
 await addPaper()
 await expect(notes).toHaveValue('')
 await library.selectOption(first)
 await summary.click()
 await expect(notes).toHaveValue('待核对样本分组')
})

test('multiple libraries edit structured bibliography, copy independently and search metadata',async({dawn},info)=>{
 const {page,workspace}=dawn;await seed(workspace);await open(page);await pdfOption(page,'文献库管理');await createLibrary(page,'Plant library');await page.getByRole('button',{name:'将此 PDF 纳入所选库',exact:true}).click();await expect(page.locator('.literature-paper')).toHaveCount(1);await page.locator('.literature-metadata summary').click();await page.getByRole('textbox',{name:'作者（每行一位）',exact:true}).pressSequentially('Wang, A');await page.getByRole('textbox',{name:'作者（每行一位）',exact:true}).press('Enter');await page.getByRole('textbox',{name:'作者（每行一位）',exact:true}).pressSequentially('Smith, B');await expect(page.getByRole('textbox',{name:'作者（每行一位）',exact:true})).toHaveValue('Wang, A\nSmith, B');await page.getByRole('textbox',{name:'标签（逗号分隔）',exact:true}).pressSequentially('roots, field');await expect(page.getByRole('textbox',{name:'标签（逗号分隔）',exact:true})).toHaveValue('roots, field');await page.getByRole('textbox',{name:'题录笔记',exact:true}).fill('Independent original notes');await page.getByRole('textbox',{name:'DOI',exact:true}).fill('10.1234/roots');await page.getByRole('button',{name:'更新完整题录',exact:true}).click();await expect(page.locator('.literature-metadata summary')).toBeVisible();const first=await page.getByRole('combobox',{name:'当前文献库',exact:true}).inputValue();await createLibrary(page,'Review library');const second=await page.getByRole('combobox',{name:'当前文献库',exact:true}).inputValue();await page.getByRole('combobox',{name:'当前文献库',exact:true}).selectOption(first);await page.getByRole('checkbox',{name:'选中此条题录',exact:true}).check();await page.getByRole('combobox',{name:'条目转入目标库',exact:true}).selectOption(second);await page.getByRole('button',{name:'复制所选条目到目标库',exact:true}).click();await page.getByRole('combobox',{name:'当前文献库',exact:true}).selectOption(second);await expect(page.locator('.literature-paper')).toHaveCount(1);await page.locator('.literature-metadata summary').click();await expect(page.getByRole('textbox',{name:'题录笔记',exact:true})).toHaveValue('Independent original notes');await page.getByRole('textbox',{name:'题录笔记',exact:true}).fill('Copy has different notes');await page.getByRole('button',{name:'更新完整题录',exact:true}).click();await page.getByRole('combobox',{name:'当前文献库',exact:true}).selectOption(first);await page.locator('.literature-metadata summary').click();await expect(page.getByRole('textbox',{name:'题录笔记',exact:true})).toHaveValue('Independent original notes');await page.getByRole('textbox',{name:'馆藏全文检索词',exact:true}).fill('10.1234/roots');await page.getByRole('checkbox',{name:'跨全部文献库',exact:true}).check();await page.getByRole('button',{name:'检索馆藏全文',exact:true}).click();await expect(page.locator('.pdf-library-hit')).toHaveCount(2);await page.screenshot({path:info.outputPath('literature-libraries.png'),animations:'disabled'})
})
test('read-only Zotero preview imports selected metadata, collection paths and copied attachments',async({dawn},info)=>{
 const {page,workspace}=dawn,bytes=await seed(workspace),storage=join(root,'storage','ATTACH');mkdirSync(storage,{recursive:true});writeFileSync(join(storage,'paper.pdf'),bytes);rmSync(importPath,{force:true});const db=new Database(importPath);db.exec(`CREATE TABLE items(itemID INTEGER,key TEXT,itemTypeID INTEGER);CREATE TABLE itemTypes(itemTypeID INTEGER,typeName TEXT);CREATE TABLE fieldsCombined(fieldID INTEGER,fieldName TEXT);CREATE TABLE itemData(itemID INTEGER,fieldID INTEGER,valueID INTEGER);CREATE TABLE itemDataValues(valueID INTEGER,value TEXT);CREATE TABLE itemAttachments(parentItemID INTEGER,itemID INTEGER,path TEXT,contentType TEXT);CREATE TABLE collections(collectionID INTEGER,parentCollectionID INTEGER,collectionName TEXT);CREATE TABLE collectionItems(collectionID INTEGER,itemID INTEGER);INSERT INTO items VALUES(1,'PAPER',1),(2,'ATTACH',2);INSERT INTO itemTypes VALUES(1,'journalArticle'),(2,'attachment');INSERT INTO fieldsCombined VALUES(1,'title'),(2,'DOI');INSERT INTO itemData VALUES(1,1,1),(1,2,2);INSERT INTO itemDataValues VALUES(1,'Zotero plant paper'),(2,'10.1234/ZOTERO');INSERT INTO itemAttachments VALUES(1,2,'storage:paper.pdf','application/pdf');INSERT INTO collections VALUES(1,NULL,'Plant research');INSERT INTO collectionItems VALUES(1,1);`);db.close();const hash=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex'),before=hash(importPath),pdfBefore=hash(join(storage,'paper.pdf'));await open(page);await pdfOption(page,'文献库管理');await createLibrary(page,'Zotero import');await page.getByRole('button',{name:'预览题录或 Zotero 文件',exact:true}).click();await expect(page.getByRole('region',{name:'导入条目预览',exact:true})).toContainText('Zotero plant paper');await expect(page.locator('.literature-paper')).toHaveCount(0);await page.getByRole('checkbox',{name:'同时复制所选条目的本地 PDF 附件（保留原文件）',exact:true}).check();await page.getByRole('button',{name:'确认所选题录入库',exact:true}).click();await expect(page.locator('.literature-paper')).toHaveCount(1);await page.locator('.literature-metadata summary').click();await expect(page.getByRole('textbox',{name:'标签（逗号分隔）',exact:true})).toHaveValue('Plant research');await expect(page.getByRole('textbox',{name:'DOI',exact:true})).toHaveValue('10.1234/zotero');expect(hash(importPath)).toBe(before);expect(hash(join(storage,'paper.pdf'))).toBe(pdfBefore);await page.screenshot({path:info.outputPath('zotero-import.png'),animations:'disabled'});await page.getByRole('button',{name:'打开馆藏 PDF',exact:true}).click();await expect(page.locator('.pdf-page canvas').first()).toHaveAttribute('data-rendered','true')
})
test('automatic raster/vector gallery persists source crops and stages image discussion in the middle',async({dawn},info)=>{
 const {page,workspace}=dawn;await seed(workspace);await open(page);await pdfOption(page,'自动图库');await page.getByRole('button',{name:'从当前 PDF 生成图库',exact:true}).click();await expect(page.locator('.pdf-gallery').getByRole('status')).toContainText('图库提取完成');await expect(page.locator('.pdf-gallery-card')).toHaveCount(2);await expect(page.locator('.pdf-gallery-card img').first()).toBeVisible();await page.screenshot({path:info.outputPath('automatic-gallery.png'),animations:'disabled'});const input=page.locator('main.main textarea.composer-field');await input.fill('Keep my discussion draft');const calls=dawn.requests.length;await page.getByRole('button',{name:'图片送入中间讨论',exact:true}).first().click();await expect(input).toBeFocused();await expect(input).toHaveValue(/Keep my discussion draft/);await expect(page.locator('main.main').getByLabel('待发引用')).toContainText('Figure');await expect(page.locator('main.main').getByLabel('待发引用')).toContainText('阅读馆藏 · Plant methods');expect(dawn.requests.length).toBe(calls);await page.screenshot({path:info.outputPath('gallery-main-discussion.png'),animations:'disabled'})
})
test('translated page preserves pixels, toggles original view and exports bilingual Word',async({dawn},info)=>{
 const {page,workspace}=dawn;await seed(workspace);await open(page);await pdfOption(page,'全文对照翻译');await page.getByRole('button',{name:'开始全文翻译',exact:true}).click();await expect(page.locator('.pdf-translation-panel').getByRole('status')).toContainText('逐段翻译已完成');await page.getByRole('button',{name:'切到版式译文',exact:true}).click();await expect(page.locator('.pdf-layout-paper canvas')).toBeVisible();await expect.poll(()=>page.locator('.pdf-layout-paper canvas').evaluate(canvas=>(canvas as HTMLCanvasElement).width)).toBeGreaterThan(1);await expect(page.locator('.pdf-layout-translation').first()).toBeVisible();await page.getByRole('button',{name:'暂看原始页面',exact:true}).click();await expect(page.locator('.pdf-layout-translation')).toHaveCount(0);await page.getByRole('button',{name:'显示译文覆盖层',exact:true}).click();await page.screenshot({path:info.outputPath('translated-layout.png'),animations:'disabled'});await page.getByRole('button',{name:'导出双语 Word',exact:true}).click();await expect.poll(()=>existsSync(join(workspace,'outputs','literature'))&&readdirSync(join(workspace,'outputs','literature')).some(name=>readdirSync(join(workspace,'outputs','literature',name)).includes('translation.docx'))).toBe(true);const exported=readdirSync(join(workspace,'outputs','literature')).map(name=>join(workspace,'outputs','literature',name,'translation.docx')).find(existsSync)!;copyFileSync(exported,info.outputPath('translation.docx'));copyFileSync(join(workspace,'advanced.pdf'),info.outputPath('source-fixture.pdf'))
})

test('manual gallery crop leaves the chat draft untouched until explicitly collected',async({dawn},info)=>{
 const {page,workspace,dir}=dawn,bytes=await seed(workspace)
 await open(page)
 await expect(page.locator('.pdf-reading-status')).toContainText('阅读记录已保存')
 await pdfOption(page,'适应整页')
 await expect(page.locator('.pdf-page canvas').first()).toHaveAttribute('data-rendered','true')
 const input=page.locator('main.main textarea.composer-field')
 await input.fill('Keep my manual collection draft')
 const calls=dawn.requests.length
 await pdfOption(page,'自动图库')
 const gallery=page.getByRole('complementary',{name:'自动文献图库',exact:true})
 const snapshot=()=>{
  const path=join(dir,'pdf-research.sqlite')
  if(!existsSync(path))return{libraries:[],papers:[],figures:[]}
  const db=new Database(path,{readonly:true})
  try{return{libraries:db.prepare('SELECT * FROM literature_libraries').all(),papers:db.prepare('SELECT * FROM literature_papers').all(),figures:db.prepare('SELECT * FROM literature_figures').all()}}
  finally{db.close()}
 }
 await expect.poll(()=>existsSync(join(dir,'pdf-research.sqlite'))).toBe(true)
 const before=snapshot()
 await gallery.getByRole('button',{name:'框选当前 PDF 图表',exact:true}).click()
 await expect(gallery).toBeHidden()
 await expect(page.getByLabel('PDF 阅读区域',{exact:true})).toBeFocused()
 await expect(page.getByRole('button',{name:'截图提问',exact:true})).toHaveAttribute('aria-pressed','false')
 const overlay=page.getByLabel('框选 PDF 图表区域'),box=(await overlay.boundingBox())!
 await page.mouse.move(box.x+box.width*.1,box.y+box.height*.2)
 await page.mouse.down()
 await page.mouse.move(box.x+box.width*.7,box.y+box.height*.65,{steps:10})
 await page.mouse.up()
 await expect(gallery).toBeVisible()
 await expect(gallery.getByRole('img',{name:'待入库框选区域',exact:true})).toBeVisible()
 expect(snapshot()).toEqual(before)
 await expect(input).toHaveValue('Keep my manual collection draft')
 await expect(page.locator('main.main').getByLabel('待发引用')).toHaveCount(0)
 await expect(page.locator('main.main .composer-card img')).toHaveCount(0)
 expect(dawn.requests.length).toBe(calls)
 await page.screenshot({path:info.outputPath('manual-gallery-pending.png'),animations:'disabled'})
 await gallery.getByRole('textbox',{name:'框选区域图注',exact:true}).fill('Manual source crop')
 await gallery.getByRole('button',{name:'将框选图存入所选库',exact:true}).click()
 await expect(gallery.getByRole('img',{name:'待入库框选区域',exact:true})).toHaveCount(0)
 await expect(gallery.locator('.pdf-gallery-card')).toHaveCount(1)
 const rows=snapshot().figures as {data:string}[],figure=JSON.parse(rows[0]!.data)
 expect(figure).toMatchObject({page:1,fingerprint:createHash('sha256').update(bytes).digest('hex'),caption:'Manual source crop',label:'框选区域',imageHash:expect.stringMatching(/^[a-f0-9]{64}$/)})
 for(const [index,value] of [.1,.2,.7,.65].entries())expect(figure.rect[index]).toBeCloseTo(value,2)
 await expect(input).toHaveValue('Keep my manual collection draft')
 expect(dawn.requests.length).toBe(calls)
 await gallery.getByRole('button',{name:'收起文献图库',exact:true}).click()
 await pdfOption(page,'自动图库')
 await expect(page.locator('.pdf-gallery-card')).toHaveCount(1)
 await expect(page.locator('.pdf-gallery-card img')).toBeVisible()
 await page.screenshot({path:info.outputPath('manual-gallery-saved.png'),animations:'disabled'})
})

test('a held figure edit cannot switch the gallery back after choosing another library',async({dawn},info)=>{
 const {page,app,workspace}=dawn;await seed(workspace);await open(page);await pdfOption(page,'自动图库')
 const gallery=page.getByRole('complementary',{name:'自动文献图库',exact:true})
 await gallery.getByRole('button',{name:'从当前 PDF 生成图库',exact:true}).click()
 await expect(gallery.getByRole('status')).toContainText('图库提取完成')
 await expect(gallery.locator('.pdf-gallery-card')).toHaveCount(2)
 const other=await page.evaluate(async()=>{
  const tasks=await window.dawn!.invoke('listTasks',{})
  if(!tasks.ok)throw Error(JSON.stringify(tasks.error))
  const sessionId=(tasks.data as {sessionId:string}[])[0]!.sessionId
  const result=await window.dawn!.invoke('editLiteratureLibrary',{sessionId,action:'create',name:'Other selection'})
  if(!result.ok)throw Error(JSON.stringify(result.error))
  return(result.data as {id:string}).id
 })
 await gallery.getByRole('button',{name:'收起文献图库',exact:true}).click();await pdfOption(page,'自动图库')
 const select=gallery.getByRole('combobox',{name:'图库所属文献库',exact:true})
 await expect(select.locator('option')).toHaveCount(3)
 await app.evaluate(({ipcMain})=>{
  const channel='dawn:workbench:invoke',handlers=(ipcMain as unknown as {_invokeHandlers:Map<string,(...args:any[])=>Promise<unknown>>})._invokeHandlers,original=handlers.get(channel)
  if(!original)throw Error('Missing actual gallery IPC handler')
  let first=true
  ipcMain.removeHandler(channel)
  ipcMain.handle(channel,async(...args:any[])=>{
   const result=await original(...args)
   if(args[1]!=='editLiteratureFigure'||!first)return result
   first=false
   return new Promise(resolve=>ipcMain.once('dawn:audit:release-gallery-edit',()=>{
    ipcMain.removeHandler(channel);ipcMain.handle(channel,original);resolve(result)
   }))
  })
 })
 try{
  const card=gallery.locator('.pdf-gallery-card').first();await card.locator('summary').click()
  await card.getByRole('textbox',{name:'图片图注',exact:true}).fill('Persisted edit before library switch')
  await card.getByRole('button',{name:'更新图片资料',exact:true}).click()
  await expect.poll(()=>app.evaluate(({ipcMain})=>ipcMain.listenerCount('dawn:audit:release-gallery-edit'))).toBe(1)
  await select.selectOption(other);await expect(gallery.locator('.pdf-gallery-card')).toHaveCount(0)
  await app.evaluate(({ipcMain})=>{ipcMain.emit('dawn:audit:release-gallery-edit')})
  // Let the real delayed IPC response and its renderer continuations settle.
  await page.waitForTimeout(300)
  await expect(select).toHaveValue(other)
  await expect(gallery.locator('.pdf-gallery-card')).toHaveCount(0)
  await page.screenshot({path:info.outputPath('gallery-kept-new-library.png')})
 }finally{await app.evaluate(({ipcMain})=>{ipcMain.emit('dawn:audit:release-gallery-edit')})}
 const db=new Database(join(dawn.dir,'pdf-research.sqlite'),{readonly:true})
 try{expect(db.prepare('SELECT data FROM literature_figures').all().some((row:any)=>JSON.parse(row.data).caption==='Persisted edit before library switch')).toBe(true)}finally{db.close()}
})
