import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { replaceEditorSource } from './code-editor-helpers.js'
import { expect, test, 在项目里开会话, 进坞 } from './fixtures.js'

test.use({ dawnOptions: { realKernels: true } })

test('opens a chat execution at the original script line, then opens a separate snapshot when the draft changes', async ({ dawn }, info) => {
  const { page, workspace } = dawn
  const python = process.env.DAWN_TEST_PYTHON
  test.skip(!python, '需要本机 Python 内核')
  expect((await page.evaluate(path => window.dawn!.invoke('setInterpreter', { language: 'python', path }),
    python!)).ok).toBe(true)
  const source = '# Measurements\r\nsample = 21\r\nprint(missing_measurement)\r\n'
  const path = join(workspace, 'execution.py')
  writeFileSync(path, source)
  await 在项目里开会话(page)
  await 进坞(page, '文件')
  await page.getByRole('button', { name: /^execution\.py\b/ }).click()
  await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
  const close = pane.getByRole('button', { name: '收起代码编辑区', exact: true })
  const chat = page.locator('.conversation[data-quote-session-id]')
  const reveal = chat.getByRole('button', { name: '查看本次运行的代码', exact: true })
  const line = pane.getByRole('button', { name: '跳转到行', exact: true })
  const name = pane.locator('.code-editor-name')
  await editor.focus()
  await editor.evaluate(el => {
    const view = (el as HTMLElement & { cmTile: { root: { view: {
      state: { doc: { line(n: number): { from: number; to: number } } }
      dispatch(spec: unknown): void
    } } } }).cmTile.root.view
    view.dispatch({ selection: { anchor: view.state.doc.line(2).from, head: view.state.doc.line(3).to } })
  })
  await pane.getByRole('button', { name: '运行选区', exact: true }).click()
  await expect(reveal).toBeVisible({ timeout: 20_000 })
  await expect(pane.getByRole('button', { name: '转到报错行 L3', exact: true })).toBeVisible()
  await close.click()
  await reveal.click()
  await expect(name).toHaveText('execution.py')
  await expect(line).toHaveText('L3')
  await expect(editor).toBeFocused()

  await replaceEditorSource(editor, 'print(941)\r\n')
  await close.click()
  await reveal.click()
  await expect(name).toContainText('执行快照')
  await expect(editor).toContainText('# Measurements')
  await expect(editor).toContainText('print(missing_measurement)')
  await expect(line).toHaveText('L3')
  await pane.screenshot({ path: info.outputPath('chat-execution-snapshot.png'), animations: 'disabled' })
  await pane.getByRole('button', { name: /^execution\.py/ }).click()
  await expect(editor).toHaveText('print(941)')
  expect(readFileSync(path, 'utf8')).toBe(source)
})
