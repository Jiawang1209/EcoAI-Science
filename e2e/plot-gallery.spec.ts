import { replaceEditorSource } from './code-editor-helpers.js'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { extname, join } from 'node:path'
import type { Page } from '@playwright/test'
import { test, expect, 在项目里开会话, 进坞, type DawnFixture } from './fixtures.js'

const r = process.env.DAWN_TEST_R ?? '/usr/local/bin/R'
let ready = false
if (r) try {
  execFileSync(r, ['--vanilla', '--slave', '-e', 'quit(status=if(requireNamespace("IRkernel",quietly=TRUE)&&requireNamespace("ggplot2",quietly=TRUE))0 else 1)'], { stdio: 'ignore', timeout: 20000 })
  ready = true
} catch { /* The real R scenario reports its missing prerequisites explicitly. */ }

const script = `library(ggplot2)
options(repr.plot.width = 6, repr.plot.height = 4, repr.plot.res = 100)
p <- ggplot(iris, aes(Sepal.Length, Petal.Length, color = Species)) +
  geom_point(size = 2.4) + theme_minimal(base_size = 12) +
  labs(title = "First figure")
print(p)`
const modifier = process.platform === 'darwin' ? 'Meta' : 'Control'
test.use({ dawnOptions: { realKernels: true, reply: '在侧边修改样式，再选区运行绘图语句。\n\n```r\n' + script + '\n```' } })

function originalBytes(src: string) {
  return src.includes(';base64,') ? Buffer.from(src.slice(src.indexOf(',') + 1), 'base64') : Buffer.from(decodeURIComponent(src.slice(src.indexOf(',') + 1)), 'utf8')
}

type CopiedFigure = { type: string; width: number; height: number; firstPixel: number[] }

async function captureFigureClipboard(page: Page) {
  // Inspect the real ClipboardItem at the browser boundary without changing the host clipboard.
  return page.evaluate(() => {
    const state = window as Window & { copiedFigure?: CopiedFigure }
    Object.defineProperty(navigator.clipboard, 'write', { configurable: true, value: async (items: ClipboardItem[]) => {
      const item = items[0]!
      const blob = await item.getType('image/png')
      const bitmap = await createImageBitmap(blob)
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
      const context = canvas.getContext('2d')!
      context.drawImage(bitmap, 0, 0)
      state.copiedFigure = {
        type: blob.type, width: bitmap.width, height: bitmap.height,
        firstPixel: Array.from(context.getImageData(0, 0, 1, 1).data),
      }
      bitmap.close()
    } })
  })
}
const copiedFigure = (page: Page) => page.evaluate(() => (window as Window & { copiedFigure?: CopiedFigure }).copiedFigure)

async function saveNextImage(dawn: DawnFixture, path: string) {
  await dawn.app.evaluate(({ BrowserWindow }, target) => {
    BrowserWindow.getAllWindows()[0]!.webContents.session.once('will-download', (_event, item) => {
      const state = globalThis as typeof globalThis & { __ecoaiPlotDownloads?: { target: string; filename: string; mediaType: string }[] }
      // Capture Chromium's suggested name before replacing the destination with
      // this test's private path. The saved basename cannot prove brand identity.
      ;(state.__ecoaiPlotDownloads ??= []).push({ target, filename: item.getFilename(), mediaType: item.getMimeType() })
      item.setSavePath(target)
    })
  }, path)
}

test.afterEach(async ({ dawn }, info) => {
  const downloads = await dawn.app.evaluate(() => (globalThis as typeof globalThis & { __ecoaiPlotDownloads?: { target: string; filename: string; mediaType: string }[] }).__ecoaiPlotDownloads ?? [])
  const evidence = downloads.map(item => {
    const bytes = existsSync(item.target) ? readFileSync(item.target) : undefined
    return { ...item, bytes: bytes?.length, sha256: bytes ? createHash('sha256').update(bytes).digest('hex') : undefined }
  })
  writeFileSync(info.outputPath('native-plot-downloads.json'), JSON.stringify(evidence, null, 2))
  if (info.status === 'passed') expect(evidence.length).toBeGreaterThan(0)
  for (const item of evidence) {
    expect(item.filename).toMatch(/^ecoai-plot-[a-zA-Z0-9_-]+\.(png|jpg|svg)$/)
    expect(extname(item.filename)).toBe(extname(item.target))
  }
})

test('real R plots keep session history, enlarge with keyboard access, and export original PNG/SVG bytes', async ({ dawn }, info) => {
  test.skip(!ready || !r, '本机缺少可用 R、IRkernel 或 ggplot2；未执行真实绘图验证')
  test.setTimeout(120000)
  const { page } = dawn
  expect((await page.evaluate(path => window.dawn!.invoke('setInterpreter', { language: 'R', path }), r!)).ok).toBe(true)
  await 在项目里开会话(page)
  await page.locator('.conversation .composer textarea').fill('R 绘图完整流程')
  await page.getByRole('button', { name: '发送', exact: true }).click()
  await page.getByRole('button', { name: '在旁边编辑', exact: true }).click()
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
  await pane.getByRole('button', { name: '运行脚本', exact: true }).click()
  const gallery = pane.getByRole('region', { name: '会话图形历史', exact: true })
  await expect(gallery).toBeVisible({ timeout: 45000 })
  const image = gallery.locator('img.kout-img')
  await expect.poll(() => image.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  const first = (await image.getAttribute('src'))!
  const outputBounds = await pane.locator('.code-editor-output').boundingBox()
  for (const name of ['上一张图', '下一张图', '导出图片']) {
    const bounds = await gallery.getByRole('button', { name, exact: true }).boundingBox()
    expect(bounds!.y).toBeGreaterThanOrEqual(outputBounds!.y)
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(outputBounds!.y + outputBounds!.height)
  }
  const trigger = gallery.getByRole('button', { name: '放大图形', exact: true })
  await trigger.hover()
  await expect(trigger).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await page.mouse.down()
  await expect(trigger).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await page.mouse.up()
  const modal = page.getByRole('dialog', { name: '图形预览', exact: true })
  await expect(modal).toBeVisible()
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab')
    expect(await modal.evaluate(el => el.contains(document.activeElement))).toBe(true)
  }
  await modal.getByRole('button', { name: '实际尺寸', exact: true }).click()
  await expect(modal.getByRole('button', { name: '适应窗口', exact: true })).toBeVisible()
  const scale = modal.getByRole('slider', { name: '图形缩放比例', exact: true })
  await expect(scale).toHaveAttribute('aria-valuetext', '100%')
  await scale.press('End')
  await expect(scale).toHaveAttribute('aria-valuetext', '400%')
  const stage = modal.locator('.kernel-plot-stage')
  await expect.poll(() => stage.evaluate(el => el.scrollWidth > el.clientWidth && el.scrollHeight > el.clientHeight)).toBe(true)
  const bounds = (await stage.boundingBox())!
  await page.mouse.move(bounds.x + 160, bounds.y + 140)
  await page.mouse.down()
  await page.mouse.move(bounds.x + 60, bounds.y + 70, { steps: 5 })
  await page.mouse.up()
  await expect.poll(() => stage.evaluate(el => ({ x: el.scrollLeft, y: el.scrollTop }))).toEqual({ x: 100, y: 70 })
  await modal.getByRole('button', { name: '适应窗口', exact: true }).click()
  await expect(scale).toHaveCount(0)
  await expect.poll(() => stage.evaluate(el => el.scrollLeft)).toBe(0)
  const pngPath = join(dawn.dir, 'original-plot.png')
  await saveNextImage(dawn, pngPath)
  await modal.getByRole('button', { name: '导出图片', exact: true }).click()
  await expect.poll(() => existsSync(pngPath) && readFileSync(pngPath).equals(originalBytes(first))).toBe(true)
  await page.keyboard.press('Escape')
  await expect(modal).toHaveCount(0)
  await expect(gallery.getByRole('button', { name: '放大图形', exact: true })).toBeFocused()

  const execute = async (code: string) => {
    await replaceEditorSource(editor, script + '\n' + code)
    await editor.press(`${modifier}+a`)
    await editor.press('ArrowRight')
    // Home stops at a visual wrap boundary. Select the whole logical line instead.
    await editor.press(process.platform === 'darwin' ? 'Control+l' : 'Alt+l')
    const selected = await editor.evaluate(el => {
      const view = (el as HTMLElement & { cmTile: { root: { view: { state: { selection: { main: { from: number; to: number } }; sliceDoc(from: number, to: number): string } } } } }).cmTile.root.view
      return view.state.sliceDoc(view.state.selection.main.from, view.state.selection.main.to)
    })
    expect(selected).toBe(code)
    await pane.getByRole('button', { name: '运行选区', exact: true }).click()
  }
  const history = async () => {
    const select = gallery.getByRole('combobox', { name: '选择历史图形', exact: true })
    if (!await select.isVisible()) await gallery.getByRole('button', { name: '图形列表', exact: true }).click()
    return select
  }
  await execute('print(p + labs(title = "Second figure")); print(p + labs(title = "Third figure"))')
  await expect((await history()).locator('option')).toHaveCount(3)
  const third = (await image.getAttribute('src'))!
  expect(third).not.toBe(first)
  await gallery.getByRole('button', { name: '放大图形', exact: true }).click()
  await modal.getByRole('button', { name: '上一张图', exact: true }).click()
  await expect(modal).toBeVisible()
  await expect(modal.locator('img')).not.toHaveAttribute('src', third)
  await modal.getByRole('button', { name: '上一张图', exact: true }).click()
  await expect(modal.locator('img')).toHaveAttribute('src', first)
  await modal.getByRole('button', { name: '关闭图形预览', exact: true }).click()

  await execute('print(p + labs(title = "Fourth figure"))')
  await expect((await history()).locator('option')).toHaveCount(4)
  await expect(image).toHaveAttribute('src', first)
  await (await history()).selectOption({ index: 3 })
  const fourth = (await image.getAttribute('src'))!
  expect(fourth).not.toBe(third)
  await execute('cat("PLOT_CONSOLE_OK\\n"); stop("PLOT_EXPECTED_ERROR")')
  await expect(pane).toContainText('PLOT_EXPECTED_ERROR', { timeout: 15000 })
  await expect(image).toHaveAttribute('src', fourth)
  await expect((await history()).locator('option')).toHaveCount(4)

  await execute(`IRdisplay::display_svg('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="100"><rect width="240" height="100" fill="white"/><text x="12" y="50">SVG Ω</text></svg>')`)
  await expect((await history()).locator('option')).toHaveCount(5)
  await (await history()).selectOption({ index: 4 })
  await expect(image).toHaveAttribute('src', /^data:image\/svg\+xml/)
  const svg = (await image.getAttribute('src'))!
  await expect.poll(() => image.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  const svgPath = join(dawn.dir, 'original-plot.svg')
  await saveNextImage(dawn, svgPath)
  await gallery.getByRole('button', { name: '导出图片', exact: true }).click()
  await expect.poll(() => existsSync(svgPath) && readFileSync(svgPath).equals(originalBytes(svg))).toBe(true)
  await dawn.app.evaluate(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0]!.webContents.session.once('will-download', event => event.preventDefault())
  })
  await gallery.getByRole('button', { name: '导出图片', exact: true }).click()
  await expect(image).toHaveAttribute('src', svg)
  await expect(gallery).not.toContainText('已保存图片')

  await (await history()).selectOption({ index: 3 })
  await page.screenshot({ path: info.outputPath('plot-history-light.png') })
  await gallery.getByRole('button', { name: '放大图形', exact: true }).click()
  await page.screenshot({ path: info.outputPath('plot-enlarged.png') })
  await page.keyboard.press('Escape')
  await page.evaluate(() => { document.documentElement.classList.remove('dawn-light'); document.documentElement.classList.add('dawn-dark') })
  await trigger.hover()
  await expect(trigger).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await page.screenshot({ path: info.outputPath('plot-history-dark.png') })
  await page.evaluate(() => { document.documentElement.classList.remove('dawn-dark'); document.documentElement.classList.add('dawn-light') })
  await page.setViewportSize({ width: 1000, height: 740 })
  await expect(gallery.getByRole('button', { name: '导出图片', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

  await pane.getByRole('button', { name: '收起代码编辑区', exact: true }).click()
  const transcriptPlot = page.locator('.conversation').getByRole('button', { name: '放大图形', exact: true }).first()
  await transcriptPlot.hover()
  await expect(transcriptPlot).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await transcriptPlot.click()
  await expect(modal).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: '在旁边编辑', exact: true }).click()
  await pane.getByRole('button', { name: '运行结果', exact: true }).click()
  // This toggle may have closed existing retained results; reopen if needed.
  if (!await gallery.isVisible()) await pane.getByRole('button', { name: '运行结果', exact: true }).click()
  await expect((await history()).locator('option')).toHaveCount(5)
  await page.getByRole('button', { name: '在这里再开一段', exact: true }).click()
  await expect(pane).toHaveCount(0)
  await expect(page.locator('.conversation').getByText('还没有对话', { exact: true })).toBeVisible()
  await page.locator('.conversation .composer textarea').fill('新会话没有旧图')
  await page.getByRole('button', { name: '发送', exact: true }).click()
  await expect(page.getByRole('tab', { name: '新会话没有旧图', exact: true })).toHaveAttribute('aria-selected', 'true')
  await page.locator('.conversation').getByRole('button', { name: '在旁边编辑', exact: true }).last().click()
  await pane.getByRole('button', { name: '运行结果', exact: true }).click()
  await expect(gallery).toHaveCount(0)
  await page.getByRole('tab', { name: 'R 绘图完整流程', exact: true }).click()
  await page.getByRole('button', { name: '在旁边编辑', exact: true }).click()
  await expect((await history()).locator('option')).toHaveCount(5)
  await page.reload()
  await page.getByText('R 绘图完整流程', { exact: true }).click()
  await page.getByRole('button', { name: '在旁边编辑', exact: true }).click()
  await pane.getByRole('button', { name: '运行结果', exact: true }).click()
  await expect((await history()).locator('option')).toHaveCount(5)
})


test('real R JPEG export keeps exact bytes and the Notebook shares the image viewer',async({dawn},info)=>{
 test.skip(!ready,'Missing explicit R/IRkernel/ggplot2')
 const {page}=dawn
 expect((await page.evaluate(path=>window.dawn!.invoke('setInterpreter',{language:'R',path}),r)).ok).toBe(true)
 await 在项目里开会话(page)
 await page.locator('.conversation .composer textarea').fill('R JPEG 原图与 Notebook')
 await page.getByRole('button',{name:'发送',exact:true}).click()
 await page.getByRole('button',{name:'在旁边编辑',exact:true}).click()
 const pane=page.getByRole('region',{name:'代码编辑区',exact:true}),editor=pane.getByRole('textbox',{name:'脚本代码编辑器',exact:true})
 await replaceEditorSource(editor, 'jpeg_file <- tempfile(fileext=".jpg")\njpeg(jpeg_file, width=400, height=300)\nplot(1:4, c(1,4,2,6), main="JPEG Original")\ndev.off()\nIRdisplay::display_jpeg(file=jpeg_file)\nunlink(jpeg_file)')
 await pane.getByRole('button',{name:'运行脚本',exact:true}).click()
 const gallery=pane.getByRole('region',{name:'会话图形历史',exact:true}),image=gallery.locator('img.kout-img')
 await expect(image).toHaveAttribute('src',/^data:image\/jpeg;base64,/,{timeout:45000})
 await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBe(400)
 const src=(await image.getAttribute('src'))!,expected=originalBytes(src)
 expect(expected.subarray(0,2).toString('hex')).toBe('ffd8')
 const target=join(dawn.dir,'original-plot.jpg')
 await saveNextImage(dawn,target)
 await gallery.getByRole('button',{name:'导出图片',exact:true}).click()
 await expect.poll(()=>existsSync(target)&&readFileSync(target).equals(expected)).toBe(true)
 await pane.getByRole('button',{name:'收起代码编辑区',exact:true}).click()
 await 进坞(page,'笔记本')
 const notebookImage=page.locator('.nb-cell').getByRole('button',{name:'放大图形',exact:true})
 await notebookImage.click()
 const dialog=page.getByRole('dialog',{name:'图形预览',exact:true})
 await expect(dialog.locator('img')).toHaveAttribute('src',src)
 await captureFigureClipboard(page)
 await dialog.getByRole('button',{name:'复制图片',exact:true}).click()
 await expect(dialog.getByRole('status')).toHaveText('图片已复制')
 expect(await copiedFigure(page)).toMatchObject({type:'image/png',width:400,height:300})
 await page.screenshot({path:info.outputPath('notebook-jpeg-expanded.png')})
 await page.keyboard.press('Escape')
 await expect(notebookImage).toBeFocused()
})

test('real Python PNG and SVG retain bytes through English narrow-window history and export',async({dawn},info)=>{
 const {page}=dawn
 const python=process.env.DAWN_TEST_PYTHON ?? '/usr/bin/python3'
 expect((await page.evaluate(path=>window.dawn!.invoke('setInterpreter',{language:'python',path}),python)).ok).toBe(true)
 await 在项目里开会话(page)
 await page.locator('.conversation .composer textarea').fill('Python 原图英文窄屏验收')
 await page.getByRole('button',{name:'发送',exact:true}).click()
 await page.getByRole('button',{name:'在旁边编辑',exact:true}).click()
 const pane=page.getByRole('region',{name:'代码编辑区',exact:true}),editor=pane.getByRole('textbox',{name:'脚本代码编辑器',exact:true})
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="180" height="70"><text x="10" y="35">中文 Ω # %</text></svg>'
 const code=`import struct, zlib
from IPython.display import display, Image, SVG
def chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xffffffff)
png_data = b"\\x89PNG\\r\\n\\x1a\\n" + chunk(b"IHDR", struct.pack(">2I5B", 8, 8, 8, 6, 0, 0, 0)) + chunk(b"IDAT", zlib.compress((b"\\x00" + bytes([230, 80, 40, 255]) * 8) * 8)) + chunk(b"IEND", b"")
display(Image(data=png_data, format="png"))
display(SVG(${JSON.stringify(svg)}))
print("PYTHON_PLOT_TEXT_RETAINED")`
 await replaceEditorSource(editor, code)
 // The language follows the original R source; save the new filename to choose Python deliberately.
 await pane.getByRole('textbox',{name:'脚本保存路径',exact:true}).fill('python-plot.py')
 await pane.getByRole('button',{name:'保存脚本',exact:true}).click()
 await expect(pane.locator('.code-editor-location')).toContainText('Python')
 await pane.getByRole('button',{name:'运行脚本',exact:true}).click()
 const gallery=pane.getByRole('region',{name:'会话图形历史',exact:true}),image=gallery.locator('img.kout-img')
 await expect(gallery).toContainText('2 / 2',{timeout:45000})
 await expect(pane.locator('.kout-text')).toContainText('PYTHON_PLOT_TEXT_RETAINED')
 await gallery.getByRole('button',{name:'上一张图',exact:true}).click()
 const pngSrc=(await image.getAttribute('src'))!
 await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBe(8)
 await captureFigureClipboard(page)
 await gallery.getByRole('button',{name:'复制图片',exact:true}).click()
 await expect(gallery.getByRole('status')).toHaveText('图片已复制')
 expect(await copiedFigure(page)).toEqual({type:'image/png',width:8,height:8,firstPixel:[230,80,40,255]})
 const pngPath=join(dawn.dir,'python-original.png')
 await saveNextImage(dawn,pngPath)
 await gallery.getByRole('button',{name:'导出图片',exact:true}).click()
 await expect.poll(()=>existsSync(pngPath)&&readFileSync(pngPath).equals(originalBytes(pngSrc))).toBe(true)
 await gallery.getByRole('button',{name:'放大图形',exact:true}).click()
 await page.locator('.kernel-plot-dialog').getByRole('button',{name:'实际尺寸',exact:true}).click()
 await page.keyboard.press('Escape')
 await page.locator('.statusbar').getByRole('button',{name:'导航栏',exact:true}).click()
 const guide=page.locator('.setup-wizard')
 await guide.getByRole('radio',{name:'English',exact:true}).click()
 await guide.getByRole('button',{name:'Skip for now',exact:true}).click()
 await page.setViewportSize({width:850,height:650})
 const english=page.getByRole('region',{name:'Conversation figure history',exact:true})
 await expect(english).toContainText('1 / 2')
 await english.getByRole('button',{name:'Enlarge figure',exact:true}).click()
 const dialog=page.getByRole('dialog',{name:'Figure preview',exact:true})
 await dialog.getByRole('button',{name:'Next figure',exact:true}).click()
 const svgSrc=(await dialog.locator('img').getAttribute('src'))!
 expect(originalBytes(svgSrc).toString('utf8')).toBe(svg)
 await expect(dialog.getByText('Image copied.',{exact:true})).toHaveCount(0)
 await dialog.getByRole('button',{name:'Copy image',exact:true}).click()
 await expect(dialog.getByRole('status')).toHaveText('Image copied.')
 expect(await copiedFigure(page)).toEqual({type:'image/png',width:180,height:70,firstPixel:[0,0,0,0]})
 const svgPath=join(dawn.dir,'python-original.svg')
 await saveNextImage(dawn,svgPath)
 await dialog.getByRole('button',{name:'Export image',exact:true}).click()
 await expect.poll(()=>existsSync(svgPath)&&readFileSync(svgPath,'utf8')===svg).toBe(true)
 expect(await dialog.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})).toBe(true)
 await page.screenshot({path:info.outputPath('python-plot-english-narrow.png')})
 await page.keyboard.press('Escape')
 await expect(english.getByRole('button',{name:'Enlarge figure',exact:true})).toBeFocused()

 await page.setViewportSize({width:1300,height:850})
 const composer=page.locator('.conversation .composer')
 const draft=composer.locator('textarea.composer-field')
 const cards=composer.getByLabel('Pending quotes',{exact:true})
 const before=dawn.chatRequests.length
 await draft.fill('Explain this scientific figure')
 await english.getByRole('button',{name:'Add to chat',exact:true}).click()
 await expect(cards).toContainText('Run 1 · Figure 2')
 await expect(cards).toContainText('Execution context only. No image attached.')
 await expect(draft).toHaveValue('Explain this scientific figure')
 expect(dawn.chatRequests).toHaveLength(before)
 await cards.getByRole('button',{name:'Remove quote 1',exact:true}).click()
 await expect(cards).toHaveCount(0)

 await english.getByRole('button',{name:'Previous figure',exact:true}).click()
 await english.getByRole('button',{name:'Enlarge figure',exact:true}).click()
 await dialog.getByRole('button',{name:'Add to chat',exact:true}).click()
 await expect(dialog).toHaveCount(0)
 await expect(draft).toBeFocused()
 await expect(cards.getByRole('img',{name:'Run 1 · Figure 1'})).toHaveAttribute('src',pngSrc)
 await cards.getByRole('button',{name:'View quote source 1',exact:true}).click()
 const firstOutput=page.locator('.nb-cell .kernel-plot-image').first()
 await expect(firstOutput.getByRole('button',{name:'Enlarge figure',exact:true})).toBeFocused()
 await expect(firstOutput.locator('img')).toHaveAttribute('src',pngSrc)
 await firstOutput.getByRole('button',{name:'Add to chat',exact:true}).click()
 await expect(cards.getByRole('img')).toHaveCount(1)
 await expect(draft).toHaveValue('Explain this scientific figure')
 expect(dawn.chatRequests).toHaveLength(before)
 await page.screenshot({path:info.outputPath('figure-reference-source.png')})
 await draft.press('Enter')
 await expect.poll(()=>dawn.chatRequests.length).toBe(before+1)
 const request=dawn.chatRequests.at(-1) as {body:{messages:{role:string;content:unknown}[]}}
 const content=request.body.messages.findLast(message=>message.role==='user')?.content
 expect(content).toEqual(expect.arrayContaining([
   expect.objectContaining({type:'text',text:expect.stringContaining('Explain this scientific figure')}),
   expect.objectContaining({type:'image_url',image_url:expect.objectContaining({url:pngSrc})}),
 ]))
 const parts=content as {type:string;text?:string}[]
 expect(parts.filter(part=>part.type==='image_url')).toHaveLength(1)
 expect(parts.find(part=>part.type==='text')?.text).toContain('Run 1 · Figure 1')
 expect(parts.find(part=>part.type==='text')?.text).toContain('PYTHON_PLOT_TEXT_RETAINED')
 expect(parts.find(part=>part.type==='text')?.text).not.toContain('dawn-script-edit')
 await expect(cards).toHaveCount(0)
})
