import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Locator, Page } from '@playwright/test'
import { replaceEditorSource } from './code-editor-helpers.js'
import { expect, test, 在项目里开会话, 进坞 } from './fixtures.js'

const mod = process.platform === 'darwin' ? 'Meta' : 'Control'

async function openFile(page: Page, name: string) {
  const editor = page.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
  if (await editor.isVisible()) {
    await editor.press(mod + '+p')
    const finder = page.getByRole('region', { name: '项目脚本搜索', exact: true })
    const search = finder.getByRole('textbox', { name: '查找项目脚本名', exact: true })
    await search.fill(name)
    await search.press('Enter')
    await finder.getByRole('button', { name, exact: true }).click()
    await expect(finder).toHaveCount(0)
    return
  }
  await 进坞(page, '文件')
  await page.getByRole('button', { name: new RegExp('^' + name.replace('.', '\\.') + '\\b') }).click()
  await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
  await expect(editor).toBeVisible()
}

function source(editor: Locator) {
  return editor.evaluate(el => {
    const node = el as HTMLElement & { cmTile: { root: { view: { state: { sliceDoc: () => string } } } } }
    return node.cmTile.root.view.state.sliceDoc()
  })
}

async function selectLine(editor: Locator, number: number, offset?: number) {
  await editor.focus()
  await editor.evaluate((el, { number, offset }) => {
    const node = el as HTMLElement & { cmTile: { root: { view: {
      state: { doc: { line: (n: number) => { from: number; to: number } } }
      dispatch: (update: { selection: { anchor: number; head?: number }; scrollIntoView: boolean }) => void
    } } } }
    const view = node.cmTile.root.view
    const { from, to } = view.state.doc.line(number)
    view.dispatch({ selection: offset === undefined ? { anchor: from, head: to } : { anchor: from + offset }, scrollIntoView: true })
  }, { number, offset })
}

test('splits two drafts, routes shortcuts and AI to the focused pane, and retains independent undo', async ({ dawn }, info) => {
  const executable = process.env.DAWN_TEST_PYTHON
  test.skip(!executable, '需要真实 Python 内核')
  test.setTimeout(65_000)
  const { page, workspace } = dawn
  const leftPath = join(workspace, 'survey.py')
  const rightPath = join(workspace, 'statistics.py')
  const originalLeft = 'value = 1\r\nprint("LEFT_RESULT", value)\r\n'
  const originalRight = 'value = 2\nprint("RIGHT_RESULT", value)\n'
  writeFileSync(leftPath, originalLeft)
  writeFileSync(rightPath, originalRight)
  writeFileSync(join(workspace, 'notes.R'), 'summary(iris)\n')
  expect((await page.evaluate(path => window.dawn!.invoke('setInterpreter', { language: 'python', path }), executable!)).ok).toBe(true)
  await 在项目里开会话(page)
  await openFile(page, 'survey.py')
  await openFile(page, 'statistics.py')
  await openFile(page, 'notes.R')
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  const tabs = pane.getByRole('region', { name: '脚本标签', exact: true })
  await tabs.getByRole('button', { name: /^survey\.py/ }).click()
  const single = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
  const leftDraft = originalLeft.replace('value = 1', 'value = 9')
  await replaceEditorSource(single, leftDraft)
  await tabs.getByRole('combobox', { name: '并排编辑', exact: true }).selectOption({ label: 'statistics.py' })
  const left = pane.getByRole('textbox', { name: '左栏 · survey.py', exact: true })
  const right = pane.getByRole('textbox', { name: '右栏 · statistics.py', exact: true })
  await expect(left).toBeVisible()
  await expect(right).toBeVisible()
  const [leftBox, rightBox] = await Promise.all([left.boundingBox(), right.boundingBox()])
  expect(leftBox!.x + leftBox!.width).toBeLessThanOrEqual(rightBox!.x + 1)
  expect(Math.abs(leftBox!.y - rightBox!.y)).toBeLessThan(2)
  await pane.screenshot({ path: info.outputPath('script-split.png') })

  await selectLine(right, 1, 0)
  await expect(tabs.getByRole('button', { name: /^statistics\.py/ })).toHaveAttribute('aria-pressed', 'true')
  await right.press(mod + '+Enter')
  const results = pane.getByRole('region', { name: '运行结果', exact: true })
  await expect(results).toContainText('RIGHT_RESULT 2')
  await expect(results).not.toContainText('LEFT_RESULT')

  await selectLine(right, 1)
  await pane.getByRole('button', { name: 'AI 选区改写', exact: true }).click()
  const rewrite = page.getByRole('region', { name: 'AI 选区改写', exact: true })
  await rewrite.getByRole('textbox', { name: '选区改写要求' }).fill('把数值设为 42')
  await rewrite.getByRole('button', { name: '直接改写选区' }).click()
  const rightDraft = originalRight.replace('value = 2', 'value = 42')
  await expect.poll(() => source(right)).toBe(rightDraft)
  expect(await source(left)).toBe(leftDraft)
  await right.press(mod + '+s')
  await expect.poll(() => readFileSync(rightPath, 'utf8')).toBe(rightDraft)
  expect(readFileSync(leftPath, 'utf8')).toBe(originalLeft)
  await left.press(mod + '+z')
  expect(await source(left)).toBe(originalLeft)
  expect(await source(right)).toBe(rightDraft)
  await right.press(mod + '+z')
  expect(await source(right)).toBe(originalRight)

  const rightChoice = tabs.getByRole('combobox', { name: '右栏', exact: true })
  await rightChoice.selectOption({ label: 'notes.R' })
  await expect(pane.getByRole('textbox', { name: '右栏 · notes.R', exact: true })).toContainText('summary(iris)')
  await expect(left).toBeVisible()
  await rightChoice.selectOption({ label: '单栏编辑' })
  await expect(single).toContainText('summary(iris)')
  await tabs.getByRole('button', { name: /^statistics\.py/ }).click()
  expect(await source(single)).toBe(originalRight)
  expect(readFileSync(rightPath, 'utf8')).toBe(rightDraft)
})

test('updates and undoes a workspace rename in a second mounted editor', async ({ dawn }) => {
  const executable = process.env.DAWN_TEST_PYTHON
  test.skip(!executable, '需要 Python 与 Jedi')
  const { page, workspace } = dawn
  const file = join(workspace, 'main.py')
  const helper = join(workspace, 'helper.py')
  const original = 'from helper import double\nprint(double(3))\n'
  const originalHelper = 'def double(value):\n    return value * 2\n'
  writeFileSync(file, original)
  writeFileSync(helper, originalHelper)
  expect((await page.evaluate(path => window.dawn!.invoke('setInterpreter', { language: 'python', path }), executable!)).ok).toBe(true)
  await 在项目里开会话(page)
  await openFile(page, 'main.py')
  await openFile(page, 'helper.py')
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  const tabs = pane.getByRole('region', { name: '脚本标签', exact: true })
  await tabs.getByRole('button', { name: /^main\.py/ }).click()
  await tabs.getByRole('combobox', { name: '并排编辑', exact: true }).selectOption({ label: 'helper.py' })
  const left = pane.getByRole('textbox', { name: '左栏 · main.py', exact: true })
  const right = pane.getByRole('textbox', { name: '右栏 · helper.py', exact: true })
  await selectLine(left, 2, 8)
  await pane.getByRole('button', { name: '解释器分析', exact: true }).click()
  const rename = pane.getByRole('region', { name: '跨文件改名', exact: true })
  await rename.getByRole('textbox', { name: '符号的新名称' }).fill('scaled')
  await rename.getByRole('button', { name: '预览改名差异', exact: true }).click()
  const review = page.getByRole('dialog', { name: '工作区改名差异', exact: true })
  await review.getByRole('button', { name: '将改名应用到草稿' }).click()
  const renamed = original.replaceAll('double', 'scaled')
  await expect.poll(() => source(left)).toBe(renamed)
  await expect.poll(() => source(right)).toBe(originalHelper.replace('double', 'scaled'))
  await right.press(mod + '+z')
  expect(await source(right)).toBe(originalHelper)
  expect(await source(left)).toBe(renamed)
  expect(readFileSync(file, 'utf8')).toBe(original)
  expect(readFileSync(helper, 'utf8')).toBe(originalHelper)
})
