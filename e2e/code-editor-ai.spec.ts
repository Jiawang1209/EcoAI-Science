import { replaceEditorSource } from './code-editor-helpers.js'
import { startLoopbackSsh } from '../tests/helpers/loopback-ssh.js'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import type { Locator, Page } from '@playwright/test'
import { test, expect, 在项目里开会话, 等进了对话, 进坞, type DawnFixture } from './fixtures.js'

const modifier = process.platform === 'darwin' ? 'Meta' : 'Control'
const finalPython = 'shared_value = 41\n# unsaved context retained\nprint(shared_value + 2)'
const savedPython = 'shared_value = 41\n# original disk comment\nprint(shared_value + 1)'
const draftPython = finalPython.replace('+ 2)', '+ 1)')
const pythonReply = '```python\n' + finalPython + '\n```'

async function openInitial(dawn: DawnFixture, title: string) {
  const { page } = dawn
  await 在项目里开会话(page)
  const chat = page.locator('.conversation .composer textarea')
  await chat.fill(title)
  await page.getByRole('button', { name: '发送', exact: true }).click()
  await page.getByRole('button', { name: '在旁边编辑', exact: true }).click()
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
  await expect(editor).toBeVisible()
  return { page, chat, pane, editor }
}

async function source(editor: Locator) {
  return editor.evaluate(el => {
    const node = el as HTMLElement & { cmTile: { root: { view: { state: { sliceDoc(): string } } } } }
    return node.cmTile.root.view.state.sliceDoc()
  })
}

async function selectLastLine(editor: Locator) {
  await editor.focus()
  await editor.press(`${modifier}+a`)
  await editor.press('ArrowRight')
  await editor.press(process.platform === 'darwin' ? 'Control+l' : 'Alt+l')
}

async function attachAndSend(page: Page, pane: Locator, editor: Locator, chat: Locator, draft: string) {
  await selectLastLine(editor)
  await pane.getByRole('button', { name: '带入对话', exact: true }).click()
  await expect(chat).toBeFocused({ timeout: 3000 })
  expect(await chat.evaluate((input: HTMLTextAreaElement) => input.selectionStart)).toBe(0)
  const context = await chat.inputValue()
  expect(context).toContain(draft)
  expect(context).toContain('需要修改的选区')
  expect(context).toContain('<!-- dawn-script-edit:')
  expect(context).toContain(draft.split('\n').at(-1)!)
  await chat.fill('请只修改最后一条输出语句，保留其余代码与未保存的注释。\n\n' + context)
  await page.getByRole('button', { name: '发送', exact: true }).click()
  const review = page.getByRole('button', { name: '查看差异', exact: true })
  await expect(review).toBeVisible()
  return review
}

test.describe('original script revision', () => {
  test.use({ dawnOptions: { reply: pythonReply } })

  test('carries the full unsaved draft, reviews a diff and applies back to the same saved script with undo', async ({ dawn }, info) => {
    const { page, pane, editor, chat } = await openInitial(dawn, '基于原脚本改代码')
    const path = join(dawn.workspace, 'ai-apply.py')
    await replaceEditorSource(editor, savedPython)
    await pane.getByRole('textbox', { name: '脚本保存路径', exact: true }).fill('ai-apply.py')
    await pane.getByRole('button', { name: '保存脚本', exact: true }).click()
    await expect.poll(() => existsSync(path) && readFileSync(path, 'utf8')).toBe(savedPython)
    await replaceEditorSource(editor, draftPython)
    const requestsBeforeAttach = dawn.requests.length
    const review = await attachAndSend(page, pane, editor, chat, draftPython)
    expect(dawn.requests.length).toBeGreaterThan(requestsBeforeAttach)
    const requests = dawn.requests as { body?: { messages?: { role?: string; content?: unknown }[] } }[]
    expect(requests.some(r => r.body?.messages?.some(m => m.role === 'user' && (
      typeof m.content === 'string' ? m.content : Array.isArray(m.content) ? m.content.map(c => (c as { text?: string }).text ?? '').join('') : ''
    ).includes(draftPython)))).toBe(true)
    expect(await source(editor)).toBe(draftPython)
    expect(readFileSync(path, 'utf8')).toBe(savedPython)
    await review.click()
    const dialog = page.getByRole('dialog', { name: '审阅脚本修改', exact: true })
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('[data-kind="del"]')).toContainText('print(shared_value + 1)')
    await expect(dialog.locator('[data-kind="add"]')).toContainText('print(shared_value + 2)')
    await expect(dialog).toContainText(path)
    expect(await source(editor)).toBe(draftPython)
    expect(readFileSync(path, 'utf8')).toBe(savedPython)
    for (let index = 0; index < 6; index++) {
      await page.keyboard.press('Tab')
      expect(await dialog.evaluate(el => el.contains(document.activeElement))).toBe(true)
    }
    await page.screenshot({ path: info.outputPath('ai-edit-diff-light.png') })
    await page.evaluate(() => document.documentElement.classList.add('dawn-dark'))
    await page.screenshot({ path: info.outputPath('ai-edit-diff-dark.png') })
    await page.setViewportSize({ width: 1000, height: 740 })
    const fit = await dialog.evaluate(el => {
      const bounds = el.getBoundingClientRect()
      const button = el.querySelector('footer button:last-child')!.getBoundingClientRect()
      return bounds.left >= 0 && bounds.right <= innerWidth && bounds.top >= 0 && bounds.bottom <= innerHeight && button.bottom <= innerHeight
    })
    expect(fit).toBe(true)
    await page.screenshot({ path: info.outputPath('ai-edit-diff-narrow.png') })
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(review).toBeFocused()
    expect(await source(editor)).toBe(draftPython)
    await review.click()
    await dialog.getByRole('button', { name: '应用到原脚本', exact: true }).click()
    await expect(dialog).toHaveCount(0)
    await expect.poll(() => source(editor)).toBe(finalPython)
    await expect(pane.locator('.code-editor-name')).toHaveText('ai-apply.py •')
    await expect(pane.getByRole('textbox', { name: '脚本保存路径', exact: true })).toHaveCount(0)
    expect(readFileSync(path, 'utf8')).toBe(savedPython)
    await editor.focus()
    await editor.press(`${modifier}+z`)
    await expect.poll(() => source(editor)).toBe(draftPython)
    await editor.press(`${modifier}+Shift+z`)
    await expect.poll(() => source(editor)).toBe(finalPython)
    await pane.getByRole('button', { name: '保存脚本', exact: true }).click()
    await expect.poll(() => readFileSync(path, 'utf8')).toBe(finalPython)
    await pane.getByRole('button', { name: '收起代码编辑区', exact: true }).click()
    await page.getByRole('button', { name: '回到原脚本', exact: true }).click()
    await expect.poll(() => source(editor)).toBe(finalPython)
    await expect(pane.locator('.code-editor-name')).toHaveText('ai-apply.py')

    const title = (await page.getByRole('tab', { selected: true }).innerText()).trim()
    await page.reload()
    await page.getByText(title, { exact: true }).click()
    await expect(page.getByRole('button', { name: '修改请求已失效', exact: true })).toBeDisabled()
    expect(readFileSync(path, 'utf8')).toBe(finalPython)
  })

  test('keeps CRLF script bytes when the native composer normalizes attached context to LF', async ({ dawn }, info) => {
    const { page } = dawn
    const path = join(dawn.workspace, 'crlf.py')
    const original = draftPython.replaceAll('\n', '\r\n')
    const expected = finalPython.replaceAll('\n', '\r\n')
    writeFileSync(path, original)
    await 在项目里开会话(page)
    const chat = page.locator('.conversation .composer textarea')
    await chat.fill('修改 Windows 换行脚本')
    await page.getByRole('button', { name: '发送', exact: true }).click()
    await expect(page.getByRole('button', { name: '在旁边编辑', exact: true })).toBeVisible()
    await 进坞(page, '文件')
    await page.getByRole('button', { name: /^crlf\.py/ }).click()
    await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
    const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
    const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
    await expect.poll(() => source(editor)).toBe(original)
    const instruction = '请修改最后一行'
    await chat.fill(instruction)
    await selectLastLine(editor)
    await pane.getByRole('button', { name: '带入对话', exact: true }).click()
    const context = await chat.inputValue()
    expect(context).toContain(draftPython)
    expect(context).not.toContain('\r')
    await expect(chat).toBeFocused({ timeout: 3000 })
    expect(await chat.evaluate((input: HTMLTextAreaElement) => input.selectionStart)).toBe(instruction.length)
    await page.keyboard.insertText('，其余代码保持原样。')
    expect(await chat.inputValue()).toBe(instruction + '，其余代码保持原样。' + context.slice(instruction.length))
    await page.getByRole('button', { name: '发送', exact: true }).click()
    const review = page.getByRole('button', { name: '查看差异', exact: true })
    await expect(review).toBeVisible()
    expect(await source(editor)).toBe(original)
    expect(readFileSync(path, 'utf8')).toBe(original)
    await review.click()
    await page.getByRole('dialog', { name: '审阅脚本修改', exact: true }).getByRole('button', { name: '应用到原脚本', exact: true }).click()
    await expect.poll(() => source(editor)).toBe(expected)
    expect(readFileSync(path, 'utf8')).toBe(original)
    await pane.getByRole('button', { name: '保存脚本', exact: true }).click()
    await expect.poll(() => readFileSync(path, 'utf8')).toBe(expected)
  })

  test('blocks an AI reply after the original draft changes before review', async ({ dawn }, info) => {
    const { page, pane, editor, chat } = await openInitial(dawn, '保留后续人工修改')
    await replaceEditorSource(editor, draftPython)
    const review = await attachAndSend(page, pane, editor, chat, draftPython)
    const later = draftPython.replace('shared_value = 41', 'shared_value = 99')
    await replaceEditorSource(editor, later)
    await review.click()
    const dialog = page.getByRole('dialog', { name: '审阅脚本修改', exact: true })
    await expect(dialog.getByRole('alert')).toContainText('原脚本草稿已改变')
    await expect(dialog.getByRole('button', { name: '应用到原脚本', exact: true })).toBeDisabled()
    await dialog.getByRole('button', { name: '暂不应用', exact: true }).click()
    expect(await source(editor)).toBe(later)
  })
})

test.describe('selection fragment revision', () => {
  test.use({ dawnOptions: { reply: '```python\nprint(shared_value + 2)\n```' } })
  test('explicitly replaces only the selected range when the AI returns a fragment', async ({ dawn }, info) => {
    const { page, pane, editor, chat } = await openInitial(dawn, '选区片段回到完整脚本')
    await replaceEditorSource(editor, draftPython)
    const review = await attachAndSend(page, pane, editor, chat, draftPython)
    await review.click()
    const dialog = page.getByRole('dialog', { name: '审阅脚本修改', exact: true })
    await dialog.getByRole('radio', { name: '仅替换所选代码', exact: true }).check()
    await expect(dialog.locator('[data-kind="del"]')).toHaveCount(1)
    await expect(dialog.locator('[data-kind="context"]').first()).toContainText('shared_value = 41')
    await dialog.getByRole('button', { name: '应用到原脚本', exact: true }).click()
    await expect.poll(() => source(editor)).toBe(finalPython)
    await expect(pane.locator('.code-editor-name')).toContainText('未保存脚本')
  })
})

const r = process.env.DAWN_TEST_R ?? '/usr/local/bin/R'
let rReady = false
if (r) try {
  execFileSync(r, ['--vanilla', '--slave', '-e', 'quit(status=if(requireNamespace("IRkernel",quietly=TRUE)&&requireNamespace("ggplot2",quietly=TRUE))0 else 1)'], { stdio: 'ignore', timeout: 20000 })
  rReady = true
} catch { /* Core apply tests above still run without a local R kernel. */ }
const finalR = 'library(ggplot2)\np <- ggplot(iris, aes(Sepal.Length, Petal.Length, color = Species)) + geom_point()\n# unsaved plot context retained\nprint(p + theme_minimal())'
const draftR = finalR.replace('print(p + theme_minimal())', 'print(p)')

test.describe('real R original-script execution', () => {
  test.use({ dawnOptions: { reply: '```R\n' + finalR + '\n```', realKernels: true } })
  test('runs the reviewed original R script and then a selection in its same real plotting kernel', async ({ dawn }, info) => {
    test.skip(!rReady || !r, '本机缺少 R、IRkernel 或 ggplot2；核心回写验收另行执行')
    test.setTimeout(120000)
    const { page, pane, editor, chat } = await openInitial(dawn, 'R 原脚本修改后绘图')
    expect((await page.evaluate(path => window.dawn!.invoke('setInterpreter', { language: 'R', path }), r!)).ok).toBe(true)
    await replaceEditorSource(editor, draftR)
    const review = await attachAndSend(page, pane, editor, chat, draftR)
    await review.click()
    await page.getByRole('dialog', { name: '审阅脚本修改', exact: true }).getByRole('button', { name: '应用到原脚本', exact: true }).click()
    await expect.poll(() => source(editor)).toBe(finalR)
    await editor.focus()
    await editor.press(`${modifier}+a`)
    await editor.press('ArrowRight')
    await pane.getByRole('button', { name: '运行脚本', exact: true }).click()
    const gallery = pane.getByRole('region', { name: '运行结果', exact: true })
    await expect(gallery).toBeVisible({ timeout: 45000 })
    await expect.poll(() => gallery.locator('img.kout-img').evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    await selectLastLine(editor)
    await pane.getByRole('button', { name: '运行选区', exact: true }).click()
    await expect(pane.getByText('选区执行', { exact: true })).toHaveCount(0)
    await expect(pane.getByText('正在当前会话内核中执行…', { exact: true })).toHaveCount(0, { timeout: 45000 })
    await expect.poll(() => page.locator('.turns img.kout-img').count()).toBe(2)
    await expect.poll(() => gallery.locator('img.kout-img').evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    await expect(pane.getByRole('alert')).toHaveCount(0)
    await page.screenshot({ path: info.outputPath('ai-edit-r-result.png') })
  })
})

test.describe('real Python reviewed draft',()=>{
 test.use({dawnOptions:{reply:pythonReply,realKernels:true}})
 test('runs a reviewed draft and a later selection in the same real Python kernel',async({dawn},info)=>{
  const {page,pane,editor,chat}=await openInitial(dawn,'Python 审阅后共享内核运行')
  const executable=process.env.DAWN_TEST_PYTHON ?? '/usr/bin/python3'
  expect((await page.evaluate(path=>window.dawn!.invoke('setInterpreter',{language:'python',path}),executable)).ok).toBe(true)
  await replaceEditorSource(editor, draftPython)
  await (await attachAndSend(page,pane,editor,chat,draftPython)).click()
  await page.getByRole('dialog',{name:'审阅脚本修改',exact:true}).getByRole('button',{name:'应用到原脚本',exact:true}).click()
  await expect.poll(()=>source(editor)).toBe(finalPython)
  await pane.getByRole('button',{name:'运行脚本',exact:true}).click()
  await expect(pane.locator('.kout-text')).toContainText('43',{timeout:45000})
  const selected=finalPython.replace('print(shared_value + 2)','print(shared_value + 3)')
  await replaceEditorSource(editor, selected);await selectLastLine(editor)
  await pane.getByRole('button',{name:'运行选区',exact:true}).click()
  await expect(pane.locator('.kout-text')).toContainText('44',{timeout:45000})
  await expect(pane.getByRole('alert')).toHaveCount(0)
  await page.screenshot({path:info.outputPath('ai-edit-python-shared-kernel.png')})
 })
})

test.describe('English source review',()=>{
 test.use({dawnOptions:{reply:pythonReply}})
 test('keeps a linked draft through language changes and reviews it in a narrow English window',async({dawn},info)=>{
  const {page,pane,editor,chat}=await openInitial(dawn,'英文差异审阅')
  await replaceEditorSource(editor, draftPython)
  await pane.getByRole('button',{name:'收起代码编辑区',exact:true}).click()
  await page.locator('.statusbar').getByRole('button',{name:'导航栏',exact:true}).click()
  const guide=page.locator('.setup-wizard')
  await guide.getByRole('radio',{name:'English',exact:true}).click()
  await guide.getByRole('button',{name:'Skip for now',exact:true}).click()
  await chat.fill('Please change the output and retain the rest of the draft.')
  await chat.press('Enter')
  await page.getByRole('button',{name:'Review changes',exact:true}).click()
  const dialog=page.getByRole('dialog',{name:'Review script revision',exact:true})
  await page.setViewportSize({width:850,height:650})
  await expect(dialog).toContainText('Based on the complete draft at submission')
  await expect(dialog.getByRole('radio')).toHaveCount(0)
  expect(await dialog.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})).toBe(true)
  await page.screenshot({path:info.outputPath('ai-edit-linked-english-narrow.png')})
  await dialog.getByRole('button',{name:'Apply to original script',exact:true}).click()
  const english=page.getByRole('textbox',{name:'Script source editor',exact:true})
  await expect.poll(()=>source(english)).toBe(finalPython)
  await english.press(`${modifier}+z`)
  await expect.poll(()=>source(english)).toBe(draftPython)
  await expect(page.getByRole('button',{name:'Return to original script',exact:true})).toBeVisible()
 })
})


test.describe('remote reviewed script identity',()=>{
 test.use({dawnOptions:{reply:pythonReply}})
 test('applies to the original SSH draft and preserves external changes on explicit save',async({dawn},info)=>{
  const ssh=await startLoopbackSsh({atomicRename:true})
  try {
   const {page}=dawn
   const invoke=async(operation:string,payload:Record<string,unknown>={})=>{
    const result=await page.evaluate(async({operation,payload})=>window.dawn!.invoke(operation,payload),{operation,payload})
    if(!result.ok)throw new Error(JSON.stringify(result.error));return result.data as any
   }
   const connection=await invoke('saveConnection',{label:'AI脚本隔离远端',host:ssh.host,port:ssh.port,username:ssh.username,secret:ssh.password})
   const providers=await invoke('getProviders')
   await invoke('createTask',{agentId:providers.agents.find((agent:any)=>agent.kind==='native').agentId,connectionId:connection.id})
   await page.reload()
   await page.getByRole('region',{name:'服务器',exact:true}).getByRole('button',{name:/新会话 刚刚/}).click()
   await 等进了对话(page)
   const chat=page.locator('.conversation .composer textarea')
   await chat.fill('审阅远端原脚本');await chat.press('Enter')
   await page.getByRole('button',{name:'在旁边编辑',exact:true}).click()
   const pane=page.getByRole('region',{name:'代码编辑区',exact:true}),editor=pane.getByRole('textbox',{name:'脚本代码编辑器',exact:true})
   await replaceEditorSource(editor, savedPython)
   await pane.getByRole('textbox',{name:'脚本保存路径',exact:true}).fill('ai-remote.py')
   await pane.getByRole('button',{name:'保存脚本',exact:true}).click()
   const target=join(ssh.workspace,'ai-remote.py')
   await expect.poll(()=>existsSync(target)&&readFileSync(target,'utf8')).toBe(savedPython)
   await replaceEditorSource(editor, draftPython)
   await chat.fill('只修改输出，保留未保存的注释');await chat.press('Enter')
   await page.getByRole('button',{name:'查看差异',exact:true}).click()
   const dialog=page.getByRole('dialog',{name:'审阅脚本修改',exact:true})
   await expect(dialog).toContainText(target)
   expect(readFileSync(target,'utf8')).toBe(savedPython)
   await dialog.getByRole('button',{name:'应用到原脚本',exact:true}).click()
   await expect.poll(()=>source(editor)).toBe(finalPython)
   expect(readFileSync(target,'utf8')).toBe(savedPython)
   writeFileSync(target,'# external remote edit\n')
   await pane.getByRole('button',{name:'保存脚本',exact:true}).click()
   await expect(pane.getByRole('alert')).toContainText('保存冲突')
   expect(await source(editor)).toBe(finalPython)
   expect(readFileSync(target,'utf8')).toBe('# external remote edit\n')
   expect(ssh.connections).toBe(1)
   await page.screenshot({path:info.outputPath('ai-edit-remote-conflict.png')})
  } finally {await ssh.close()}
 })
})

test.describe('review separated changes in a scientific script', () => {
  const draft = [
    'import pandas as pd',
    '',
    'samples = pd.read_csv("samples.csv")',
    'samples = samples.dropna()',
    'samples = samples.copy()',
    'samples["site"] = samples["site"].str.strip()',
    '',
    'def summarize(data):',
    '    return (data.groupby("site")',
    '            .agg(n=("biomass", "count"),',
    '                 mean=("biomass", "mean"))',
    '            .reset_index())',
    '',
    'results = summarize(samples)',
    'results = results.sort_values("mean", ascending=False)',
    'print(results.head())',
    'results.to_csv("summary.csv")',
  ].join('\n')
  const revision = draft.replace('dropna()', 'dropna(subset=["site", "biomass"])').replace('"summary.csv")', '"summary.csv", index=False)')
  test.use({ dawnOptions: { reply: '```python\n' + revision + '\n```' } })
  test('shows out-of-selection edits, navigates changes and restores the full draft on undo', async ({ dawn }, info) => {
    const { page, pane, editor, chat } = await openInitial(dawn, '检查样地生物量统计脚本')
    await replaceEditorSource(editor, draft)
    await selectLastLine(editor)
    await pane.getByRole('button', { name: '带入对话', exact: true }).click()
    await chat.fill('导出时不要保存索引列。\n\n' + await chat.inputValue())
    await page.getByRole('button', { name: '发送', exact: true }).click()
    await page.getByRole('button', { name: '查看差异', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: '审阅脚本修改' })
    await expect(dialog).toContainText('完整脚本会改动选区以外的行')
    await expect(dialog.locator('[data-current]')).toContainText('dropna()')
    await dialog.getByRole('button', { name: '后一处变更' }).click()
    await expect(dialog.locator('[data-current]')).toContainText('to_csv(')
    await expect(dialog.locator('[data-current]')).toBeInViewport()
    await page.screenshot({ path: info.outputPath('changes.png') })
    await dialog.getByRole('button', { name: '前一处变更' }).click()
    await dialog.getByRole('button', { name: '应用到原脚本' }).click()
    await expect.poll(() => source(editor)).toBe(revision)
    await expect(editor.locator('.cm-activeLine')).toContainText('dropna(subset=')
    await editor.press(modifier + '+z')
    await expect.poll(() => source(editor)).toBe(draft)
  })
  test('accepts only the reviewed export change without modifying data cleaning', async ({ dawn }) => {
    const { page, pane, editor, chat } = await openInitial(dawn, '检查样地生物量统计脚本')
    await replaceEditorSource(editor, draft)
    await selectLastLine(editor)
    await pane.getByRole('button', { name: '带入对话', exact: true }).click()
    await chat.fill('导出时不要保存索引列。\n\n' + await chat.inputValue())
    await page.getByRole('button', { name: '发送', exact: true }).click()
    await page.getByRole('button', { name: '查看差异', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: '审阅脚本修改' })
    await expect(dialog).toContainText('完整脚本会改动选区以外的行')
    await expect(dialog.locator('[data-current]')).toContainText('dropna()')
    await dialog.getByRole('checkbox', { name: '采用第 1 处变更（共 2 处）' }).uncheck()
    await dialog.getByRole('button', { name: '应用到原脚本' }).click()
    await expect.poll(() => source(editor)).toBe(draft.replace('"summary.csv")', '"summary.csv", index=False)'))
    await expect(editor.locator('.cm-activeLine')).toContainText('to_csv(')
    await editor.press(modifier + '+z')
    await expect.poll(() => source(editor)).toBe(draft)
  })
})

test.describe('independent run of a pending script suggestion', () => {
  test.use({ dawnOptions: { reply: '```python\nprint(21 * 2)\n```', realKernels: true } })
  test('runs and reruns the pending reply without changing the original draft', async ({ dawn }) => {
    const python = process.env.DAWN_TEST_PYTHON
    test.skip(!python || !existsSync(python), '缺少显式测试 Python')
    const configured = await dawn.page.evaluate(path => window.dawn!.invoke('setInterpreter', { language: 'python', path }), python!)
    expect(configured.ok).toBe(true)
    const { page, pane, editor, chat } = await openInitial(dawn, '对照观测值计算')
    const original = 'value = 20\nprint(value)'
    await replaceEditorSource(editor, original)
    await selectLastLine(editor)
    await pane.getByRole('button', { name: '带入对话', exact: true }).click()
    await chat.fill('给出独立计算示例。\n\n' + await chat.inputValue())
    await page.getByRole('button', { name: '发送', exact: true }).click()
    const answer = page.locator('main.main .turn.agent').last()
    await answer.getByRole('button', { name: '运行此代码块', exact: true }).click()
    const rerun = answer.getByRole('button', { name: '重跑此代码块', exact: true })
    await expect(rerun).toBeEnabled({ timeout: 45000 })
    await rerun.click()
    await expect(rerun).toBeEnabled({ timeout: 45000 })
    await expect(page.locator('main.main .kout-text').filter({ hasText: '42' })).toHaveCount(2)
    await expect.poll(() => source(editor)).toBe(original)
    await answer.getByRole('button', { name: '查看差异', exact: true }).click()
    await expect(page.getByRole('dialog', { name: '审阅脚本修改' })).toContainText('print(21 * 2)')
  })
})

test.describe('removable script selection references', () => {
  test.use({ dawnOptions: { reply: '```python\nprint(shared_value + 2)\n```' } })

  test('asks about the selected code, then reviews an explicit edit in the original draft after switching scripts', async ({ dawn }) => {
    const { page, pane, editor, chat } = await openInitial(dawn, '创建选区引用验证脚本')
    const path = join(dawn.workspace, 'source-reference.py')
    const other = join(dawn.workspace, 'another-script.py')
    writeFileSync(other, 'print("other file")\n')
    await replaceEditorSource(editor, savedPython)
    await pane.getByRole('textbox', { name: '脚本保存路径', exact: true }).fill('source-reference.py')
    await pane.getByRole('button', { name: '保存脚本', exact: true }).click()
    await expect.poll(() => existsSync(path) && readFileSync(path, 'utf8')).toBe(savedPython)
    await replaceEditorSource(editor, draftPython)

    const composer = page.locator('.conversation .composer')
    const quotes = composer.getByLabel('待发引用', { exact: true })
    const selectByShortcut = async () => {
      await selectLastLine(editor)
      await editor.press(modifier + '+l')
      await expect(quotes).toContainText('source-reference.py · L3')
    }
    const lastUser = () => {
      const request = dawn.chatRequests.at(-1) as { body: { messages: { role: string; content: string | {text?: string}[] }[] } }
      const content = request.body.messages.findLast(message => message.role === 'user')!.content
      return typeof content === 'string' ? content : content.map(part => part.text ?? '').join('\n')
    }

    await chat.fill('解释这行代码')
    const count = dawn.chatRequests.length
    await selectByShortcut()
    await expect(chat).toBeFocused()
    await expect(chat).toHaveValue('解释这行代码')
    expect(dawn.chatRequests).toHaveLength(count)
    await quotes.getByRole('button', { name: '移除引用 1', exact: true }).click()
    await expect(quotes).toHaveCount(0)
    await expect(chat).toHaveValue('解释这行代码')
    await selectLastLine(editor)
    await editor.press('Shift+F10')
    await page.getByRole('menuitem', { name: '添加到对话', exact: true }).click()
    await expect(quotes).toContainText('print(shared_value + 1)')
    await chat.press('Enter')
    await expect.poll(() => dawn.chatRequests.length).toBe(count + 1)
    await expect(composer.getByRole('button', { name: '发送', exact: true })).toBeEnabled()
    expect(lastUser()).toContain('> print(shared_value + 1)')
    expect(lastUser()).toContain('解释这行代码')
    expect(lastUser()).not.toContain('unsaved context retained')
    expect(lastUser()).not.toContain('dawn-script-edit')
    await expect(page.getByRole('button', { name: '查看差异', exact: true })).toHaveCount(0)
    expect(await source(editor)).toBe(draftPython)

    await selectByShortcut()
    await chat.fill('把这一行改成加 2 可以吗')
    const beforeQuestion = dawn.chatRequests.length
    await chat.press('Enter')
    await expect.poll(() => dawn.chatRequests.length).toBe(beforeQuestion + 1)
    await expect(composer.getByRole('button', { name: '发送', exact: true })).toBeEnabled()
    expect(lastUser()).toContain('> print(shared_value + 1)')
    expect(lastUser()).toContain('把这一行改成加 2 可以吗')
    expect(lastUser()).not.toContain('unsaved context retained')
    expect(lastUser()).not.toContain('dawn-script-edit')
    await expect(page.getByRole('button', { name: '查看差异', exact: true })).toHaveCount(0)
    expect(await source(editor)).toBe(draftPython)

    await selectByShortcut()
    await replaceEditorSource(editor, draftPython.replace('+ 1)', '+ 9)'))
    await chat.fill('把这一行改成加 2')
    const staleCount = dawn.chatRequests.length
    await chat.press('Enter')
    await expect(composer).toContainText('选区已变化，请重新选择代码后带入对话')
    expect(dawn.chatRequests).toHaveLength(staleCount)
    await expect(quotes).toBeVisible()
    await expect(chat).toHaveValue('把这一行改成加 2')
    await replaceEditorSource(editor, draftPython)
    await pane.getByRole('button', { name: '收起代码编辑区', exact: true }).click()
    await quotes.getByRole('button', { name: '查看引用来源 1', exact: true }).click()
    await expect(pane).toBeVisible()
    await expect(pane.locator('.code-editor-name')).toContainText('source-reference.py')

    await pane.getByRole('button', { name: '收起代码编辑区', exact: true }).click()
    await 进坞(page, '文件')
    await page.getByRole('button', { name: /^another-script\.py/ }).click()
    await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
    await expect(pane.locator('.code-editor-name')).toHaveText('another-script.py')
    await expect(quotes).toContainText('source-reference.py')

    await chat.press('Enter')
    const review = page.getByRole('button', { name: '查看差异', exact: true })
    await expect(review).toBeVisible()
    expect(lastUser()).toContain(draftPython)
    expect(lastUser()).toContain('内容为替换选区的代码')
    await review.click()
    const dialog = page.getByRole('dialog', { name: '审阅脚本修改', exact: true })
    await expect(dialog).toContainText('source-reference.py')
    await expect(dialog.locator('[data-kind="add"]')).toContainText('print(shared_value + 2)')
    await dialog.getByRole('button', { name: '应用到原脚本', exact: true }).click()
    await expect.poll(() => source(editor)).toBe(finalPython)
    expect(readFileSync(path, 'utf8')).toBe(savedPython)
    expect(readFileSync(other, 'utf8')).toBe('print("other file")\n')
    await editor.press(modifier + '+z')
    await expect.poll(() => source(editor)).toBe(draftPython)

    await pane.getByRole('button', { name: 'another-script.py', exact: true }).click()
    const sent = page.locator('.turn.user').filter({hasText: '把这一行改成加 2'}).last()
    await sent.getByRole('button', { name: '修改', exact: true }).click()
    const historical = page.getByRole('textbox', { name: '修改这段话', exact: true })
    await historical.fill('把这段代码改成加 2')
    await historical.press('Enter')
    await expect(review).toBeVisible()
    await review.click()
    await expect(dialog).toContainText('source-reference.py')
  })
})

for (const language of ['python', 'R'] as const) {
  for (const selection of [true, false]) {
    const first = language === 'python' ? 'raise Exception("outside selection")' : 'stop("outside selection")'
    const draft = (selection ? first : 'x = 41') + '\nprint(0)'
    const reply = selection ? 'print(42)' : 'x = 41\nprint(x + 1)'
    test.describe('explicit reviewed execution ' + language + (selection ? ' selection' : ' script'), () => {
      test.use({ dawnOptions: { reply: '```' + language + '\n' + reply + '\n```', realKernels: true } })
      test('runs exactly the reviewed code without saving it', async ({ dawn }) => {
        const executable = language === 'R' ? process.env.DAWN_TEST_R : process.env.DAWN_TEST_PYTHON
        test.skip(!executable, '需要显式指定真实解释器')
        test.setTimeout(100_000)
        const { page, pane, editor, chat } = await openInitial(dawn, '确认修改后运行 ' + language)
        expect((await page.evaluate(args => window.dawn!.invoke('setInterpreter', args), { language, path: executable! })).ok).toBe(true)
        await replaceEditorSource(editor, draft)
        const path = 'reviewed.' + (language === 'python' ? 'py' : 'R')
        await pane.getByRole('textbox', { name: '脚本保存路径', exact: true }).fill(path)
        await pane.getByRole('button', { name: '保存脚本', exact: true }).click()
        const disk = () => readFileSync(join(dawn.workspace, path), 'utf8')
        await expect.poll(() => existsSync(join(dawn.workspace, path)) && disk()).toBe(draft)
        await (await attachAndSend(page, pane, editor, chat, draft)).click()
        const dialog = page.getByRole('dialog', { name: '审阅脚本修改' })
        if (selection) await dialog.getByRole('radio', { name: '仅替换所选代码' }).check()
        await expect(pane.locator('.kout-text')).toHaveCount(0)
        await dialog.getByRole('button', { name: selection ? '应用并运行 L2' : '应用并运行整个脚本', exact: true }).click()
        await expect(pane.locator('.kout-text')).toContainText('42', { timeout: 45000 })
        await expect.poll(() => source(editor)).toBe(selection ? first + '\n' + reply : reply)
        await expect(pane.getByRole('alert')).toHaveCount(0)
        expect(disk()).toBe(draft)
      })
    })
  }
}
