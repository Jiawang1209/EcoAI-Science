import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, 在项目里开会话, 进坞, type DawnFixture } from './fixtures.js'

const mod = process.platform === 'darwin' ? 'Meta' : 'Control'
type EditorView = {
  state: { sliceDoc: () => string; doc: { line: (number: number) => { from: number; to: number } } }
  dispatch: (change: { selection: { anchor: number; head: number }; scrollIntoView: boolean }) => void
}

async function openSelectionScript(dawn: DawnFixture, source: string, first: number, last = first, name = 'rewrite.py') {
  const { page, workspace } = dawn
  const file = join(workspace, name)
  writeFileSync(file, source)
  await 在项目里开会话(page)
  await 进坞(page, '文件')
  await page.getByRole('button', { name: new RegExp('^' + name.replace('.', '\\.') + '\\b') }).click()
  await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
  const draft = () => editor.evaluate(el => (el as HTMLElement & { cmTile: { root: { view: EditorView } } }).cmTile.root.view.state.sliceDoc())
  const select = (start: number, end: number) => editor.evaluate((el, [from, to]) => {
    const view = (el as HTMLElement & { cmTile: { root: { view: EditorView } } }).cmTile.root.view
    view.dispatch({ selection: { anchor: view.state.doc.line(from!).from, head: view.state.doc.line(to!).to }, scrollIntoView: true })
  }, [start, end])
  await select(first, last)
  await pane.getByRole('button', { name: 'AI 选区改写', exact: true }).click()
  const panel = page.getByRole('region', { name: 'AI 选区改写', exact: true })
  const input = panel.getByRole('textbox', { name: '选区改写要求', exact: true })
  const generate = async (instruction: string) => {
    await input.fill(instruction)
    await panel.getByRole('button', { name: '直接改写选区', exact: true }).click()
  }
  return { file, pane, editor, draft, select, panel, input, generate }
}

function rewriteRequests(dawn: DawnFixture) {
  return (dawn.requests as { body?: { messages?: { role?: string; content?: unknown }[]; tools?: unknown[] } }[])
    .flatMap(({ body }) => {
      const messages = body?.messages ?? []
      if (!messages.some(message => JSON.stringify(message.content)?.includes('Rewrite only the selected source according to the instruction.'))) return []
      const question = messages.find(message => message.role === 'user')?.content
      const request = typeof question === 'string' ? question : Array.isArray(question)
        ? question.map(item => item.text ?? '').join('') : ''
      return [{ context: JSON.parse(request), tools: body?.tools }]
    })
}

test.use({ dawnOptions: { firstChunkDelayMs: 650 } })

test('rewrites one selected line in a CRLF draft and leaves disk and chat untouched', async ({ dawn }, info) => {
  const source = 'raise RuntimeError("keep outside the selection")\r\nvalue = 1\r\nprint(value)\r\n'
  const { file, editor, draft, input, panel } = await openSelectionScript(dawn, source, 2)
  await expect(input).toBeFocused()
  await input.fill('把选区中的数值改成 42')
  await panel.screenshot({ path: info.outputPath('selection-rewrite-prompt.png') })
  await input.press('Enter')
  await expect.poll(draft).toBe(source.replace('value = 1', 'value = 42'))
  await expect(panel).toHaveCount(0)
  const [request] = rewriteRequests(dawn)
  expect(request?.context).toMatchObject({ selected: 'value = 1', suffix: '\r\nprint(value)\r\n', instruction: '把选区中的数值改成 42' })
  expect(request?.tools ?? []).toHaveLength(0)
  expect(readFileSync(file, 'utf8')).toBe(source)
  await editor.press(mod + '+z')
  expect(await draft()).toBe(source)
})

test('shows in-flight code, then cancels the stream and rejects a selection that moved', async ({ dawn }, info) => {
  const source = 'value = 1\nprint(value)\n'
  const { draft, panel, input, generate, select } = await openSelectionScript(dawn, source, 1)
  await generate('流式展示改写建议')
  const partial = panel.getByLabel('流式改写建议')
  await expect(partial).toContainText('model preview line')
  expect(await draft()).toBe(source)
  await panel.screenshot({ path: info.outputPath('selection-rewrite-stream.png') })
  await panel.getByRole('button', { name: '终止改写', exact: true }).click()
  await expect(partial).toHaveCount(0)
  await expect(input).toBeEditable()
  expect(rewriteRequests(dawn)).toHaveLength(1)
  await generate('再次流式展示改写建议')
  await expect.poll(() => rewriteRequests(dawn).length).toBe(2)
  await select(2, 2)
  await expect(panel.getByRole('alert')).toHaveText('选区或草稿已变化，请重新请求改写')
  await expect(partial).toHaveCount(0)
  expect(await draft()).toBe(source)
})

test('reviews a large rewrite before the user can apply and run just the reviewed selection', async ({ dawn }, info) => {
  const executable = process.env.DAWN_TEST_PYTHON
  test.skip(!executable, '需要真实 Python')
  expect((await dawn.page.evaluate(path => window.dawn!.invoke('setInterpreter', { language: 'python', path }), executable!)).ok).toBe(true)
  const untouched = 'raise RuntimeError("outside range must stay untouched")\n'
  const source = untouched + Array.from({ length: 22 }, (_, index) => 'step_' + index + ' = ' + index).join('\n') + '\n'
  const { file, draft, pane, generate } = await openSelectionScript(dawn, source, 2, 23)
  await generate('精简选区并输出四十二')
  const review = dawn.page.getByRole('dialog', { name: '审阅选区改写', exact: true })
  await expect(review.locator('[data-kind="add"]')).toHaveText(/print\(21 \* 2\)/)
  expect(await draft()).toBe(source)
  await review.screenshot({ path: info.outputPath('selection-rewrite-review.png') })
  await review.getByRole('button', { name: '应用并运行改写选区', exact: true }).click()
  await expect.poll(draft).toBe(untouched + 'print(21 * 2)\n')
  await expect(review).toHaveCount(0)
  await expect(pane.getByText('42', { exact: true })).toBeVisible()
  expect(readFileSync(file, 'utf8')).toBe(source)
})

test('rewrites only the selected R expression using the current model', async ({ dawn }) => {
  const source = '# 样地编号\nvalue <- 1\nprint(value)\n'
  const { file, draft, generate } = await openSelectionScript(dawn, source, 2, 2, 'rewrite.R')
  await generate('把 R 选区中的数值改成 42')
  await expect.poll(draft).toBe(source.replace('value <- 1', 'value <- 42'))
  expect(rewriteRequests(dawn)[0]?.context).toMatchObject({ language: 'R', selected: 'value <- 1' })
  expect(readFileSync(file, 'utf8')).toBe(source)
})
