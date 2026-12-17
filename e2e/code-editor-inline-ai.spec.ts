import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Locator } from '@playwright/test'
import { expect, test, 在项目里开会话, 进坞, type DawnFixture } from './fixtures.js'

const modifier = process.platform === 'darwin' ? 'Meta' : 'Control'
type EditorView = {
  state: { sliceDoc: () => string; doc: { length: number } }
  dispatch: (change: { selection: { anchor: number } }) => void
}

async function openScript(dawn: DawnFixture, name: string, source: string) {
  const { page, workspace } = dawn
  const file = join(workspace, name)
  writeFileSync(file, source)
  await 在项目里开会话(page)
  await 进坞(page, '文件')
  await page.getByRole('button', { name: new RegExp('^' + name.replace('.', '\\.') + '\\b') }).click()
  await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
  const draft = () => editor.evaluate(node => (node as HTMLElement & { cmTile: { root: { view: EditorView } } }).cmTile.root.view.state.sliceDoc())
  const cursor = async (anchor: number) => {
    await editor.focus()
    await editor.evaluate((node, position) => {
      const view = (node as HTMLElement & { cmTile: { root: { view: EditorView } } }).cmTile.root.view
      view.dispatch({ selection: { anchor: position } })
    }, anchor)
  }
  return { file, pane, editor, draft, cursor }
}

function modelRequests(dawn: DawnFixture) {
  const text = (content: unknown) => typeof content === 'string' ? content : JSON.stringify(content)
  return (dawn.requests as { body?: { messages?: { role?: string; content?: unknown }[]; tools?: unknown[] } }[])
    .flatMap(({ body }) => {
      const messages = body?.messages ?? []
      if (!messages.some(message => text(message.content)?.includes('Complete the current source line between prefix and suffix.'))) return []
      const question = messages.find(message => message.role === 'user')?.content
      const request = typeof question === 'string' ? question : Array.isArray(question)
        ? question.map(item => item.text ?? '').join('') : ''
      return [{ context: JSON.parse(request) as { language: string; prefix: string; suffix: string }, tools: body?.tools }]
    })
}

test.use({ dawnOptions: { firstChunkDelayMs: 850 } })

test('accepts only current Python inline suggestions and isolates acceptance in undo history', async ({ dawn }, info) => {
  const source = '# excluded from the model ' + 'x'.repeat(4_150) + '\nresult = \nprint(result)\n'
  const position = source.indexOf('\nprint')
  const { file, pane, editor, draft, cursor } = await openScript(dawn, 'inline.py', source)
  const ghost = pane.locator('.cm-inline-ai-suggestion')
  await cursor(position)
  await editor.press('Alt+/')
  await expect.poll(() => modelRequests(dawn).length).toBe(1)
  await expect(ghost).toHaveText('42')
  const [first] = modelRequests(dawn)
  expect(first!.context).toEqual({ language: 'python', prefix: source.slice(position - 4_000, position), suffix: source.slice(position) })
  expect(first!.tools ?? []).toEqual([])
  expect(await draft()).toBe(source)
  await pane.screenshot({ path: info.outputPath('inline-python.png') })
  await editor.press('Escape')
  await expect(ghost).toHaveCount(0)
  expect(await draft()).toBe(source)

  await editor.press('Alt+/')
  await expect.poll(() => modelRequests(dawn).length).toBe(2)
  await expect(pane.getByRole('status').filter({ hasText: '正在生成行内建议' })).toBeVisible()
  await editor.press('ArrowLeft')
  await expect(pane.getByRole('status').filter({ hasText: '正在生成行内建议' })).toHaveCount(0)
  await cursor(position)
  await editor.press('Alt+/')
  await expect.poll(() => modelRequests(dawn).length).toBe(3)
  await expect(ghost).toHaveText('42')
  await editor.press('Tab')
  await expect(ghost).toHaveCount(0)
  expect(await draft()).toBe(source.slice(0, position) + '42' + source.slice(position))
  expect(readFileSync(file, 'utf8')).toBe(source)
  await editor.press(modifier + '+z')
  expect(await draft()).toBe(source)
  expect(await dawn.page.locator('main .turn.user').count()).toBe(0)
})

test('offers automatic R suggestions only after opt-in, and pauses them on other tabs', async ({ dawn }) => {
  const source = 'result <- '
  const { file, pane, editor, draft, cursor } = await openScript(dawn, 'inline.R', source)
  const ghost = pane.locator('.cm-inline-ai-suggestion')
  await cursor(source.length)
  await editor.press('x')
  expect(await draft()).toBe(source + 'x')
  await editor.press(modifier + '+Shift+p')
  const commands = pane.getByRole('combobox', { name: '筛选编辑命令' })
  await commands.fill('AI 行内补全')
  await commands.press('Enter')
  const panel = pane.getByRole('region', { name: 'AI 行内补全', exact: true })
  const automatic = panel.getByRole('checkbox', { name: '输入停顿后自动预测' })
  await expect(automatic).not.toBeChecked()
  await expect.poll(() => modelRequests(dawn).length).toBe(0)
  await automatic.check()
  await cursor(source.length + 1)
  await editor.press('Backspace')
  await editor.press('Space')
  await expect(ghost).toHaveText('sum(c(1, 2))')
  expect(modelRequests(dawn)[0]?.context).toEqual({ language: 'R', prefix: source + ' ', suffix: '' })
  expect(await draft()).toBe(source + ' ')
  await editor.press('Tab')
  expect(await draft()).toBe(source + ' sum(c(1, 2))')
  const tabs = pane.getByRole('region', { name: '脚本标签', exact: true })
  await tabs.getByRole('button', { name: '管理脚本标签' }).click()
  await tabs.getByRole('button', { name: '另建脚本草稿' }).click()
  await expect(panel).toHaveCount(0)
  await editor.press('x')
  await dawn.page.waitForTimeout(1_000) // Cross the 900 ms automatic request window in the other tab.
  expect(modelRequests(dawn)).toHaveLength(1)
  await tabs.locator('.code-script-tab').filter({ hasText: 'inline.R' }).click()
  await editor.press(modifier + '+Shift+p')
  await commands.fill('AI 行内补全')
  await commands.press('Enter')
  await expect(automatic).toBeChecked()
  await automatic.uncheck()
  await cursor((await draft()).length)
  await editor.press('Space')
  await panel.getByRole('button', { name: '预测一次' }).click()
  await expect(ghost).toHaveText('sum(c(1, 2))')
  await editor.press('Escape')
  expect(readFileSync(file, 'utf8')).toBe(source)
})
