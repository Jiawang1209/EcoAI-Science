import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Locator } from '@playwright/test'
import { replaceEditorSource } from './code-editor-helpers.js'
import { expect, test, 在项目里开会话, 进坞, type DawnFixture } from './fixtures.js'

const mod = process.platform === 'darwin' ? 'Meta' : 'Control'
test.use({ dawnOptions: { realKernels: true } })

async function open(dawn: DawnFixture, language: 'python' | 'R', text: string) {
  const { page } = dawn
  const name = language === 'R' ? 'scope.R' : 'scope.py'
  const executable = language === 'R' ? process.env.DAWN_TEST_R : process.env.DAWN_TEST_PYTHON
  test.skip(!executable, '需要本机 Python/R 内核')
  expect((await page.evaluate(args => window.dawn!.invoke('setInterpreter', args), { language, path: executable! })).ok).toBe(true)
  const path = join(dawn.workspace, name)
  writeFileSync(path, text)
  await 在项目里开会话(page)
  await 进坞(page, '文件')
  await page.getByRole('button', { name: new RegExp('^' + name.replace('.', '\\.') + '\\b') }).click()
  await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
  const output = pane.getByRole('region', { name: '运行结果', exact: true })
  return { pane, editor, output, path }
}

async function select(editor: Locator, start: number, end?: number) {
  await editor.focus()
  await editor.evaluate((el, { start, end }) => {
    const node = el as HTMLElement & { cmTile: { root: { view: {
      state: { doc: { line: (number: number) => { from: number; to: number } } }
      dispatch: (spec: unknown) => void
    } } } }
    const view = node.cmTile.root.view
    const anchor = view.state.doc.line(start).from
    const head = end === undefined ? anchor : view.state.doc.line(end).to
    view.dispatch({ selection: { anchor, head }, scrollIntoView: true })
  }, { start, end })
}

for (const language of ['python', 'R'] as const) {
  test(language + ' executes only the complete expression, advances, and can explicitly run the entire script', async ({ dawn }, info) => {
    const text = 'print(\n    40 + 2\n)\n# next expression\nprint(9317)\n'
    const { pane, editor, output, path } = await open(dawn, language, text)
    await select(editor, 2)
    await editor.press('Shift+Enter')
    await expect(output.locator('.kout-text').filter({ hasText: /\b42\b/ }).first()).toBeVisible({ timeout: 20_000 })
    await expect(output).not.toContainText('9317')
    await expect(pane.getByRole('button', { name: '跳转到行', exact: true })).toHaveText('L5')
    await pane.screenshot({ path: info.outputPath(language + '-expression.png') })
    await select(editor, 1, 3)
    await editor.press(mod + '+Shift+Enter')
    await expect(output).toContainText('9317', { timeout: 20_000 })
    await expect(pane.getByRole('button', { name: '运行选区', exact: true })).toBeVisible()
    await replaceEditorSource(editor, 'print(9511)\nprint(\n    82 + 1\n')
    await select(editor, 2)
    await editor.press('Shift+Enter')
    await expect(pane.getByRole('alert').filter({ hasText: '无法确认完整表达式' })).toBeVisible()
    expect(readFileSync(path, 'utf8')).toBe(text)
  })
}

test('executes only the requested Python line, containing function or marked section from the command palette', async ({ dawn }) => {
  const script = [
    'raise RuntimeError("outside the chosen range")',
    '# %% Definition',
    'def measure(value):',
    '    return value * 2',
    'print(measure(21))',
    '# %% Selected section',
    'print("section result")',
    '# %% Other section',
    'raise RuntimeError("another section")',
    '',
  ].join('\n')
  const { pane, editor, output } = await open(dawn, 'python', script)
  const command = async (name: string) => {
    await editor.press(mod + '+Shift+p')
    const search = pane.getByRole('combobox', { name: '筛选编辑命令', exact: true })
    await search.fill(name)
    await search.press('Enter')
  }
  await select(editor, 4)
  await command('执行函数定义')
  await expect(output.getByText('执行完成，无输出', { exact: true })).toBeVisible({ timeout: 20_000 })
  await select(editor, 5)
  await command('执行当前行')
  await expect(output.locator('.kout-text').filter({ hasText: /\b42\b/ }).first()).toBeVisible()
  await select(editor, 7)
  await command('执行当前段')
  await expect(output).toContainText('section result')
  await expect(output).not.toContainText('another section')
})
