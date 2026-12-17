import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { replaceEditorSource } from './code-editor-helpers.js'
import { expect, test, 在项目里开会话, 进坞 } from './fixtures.js'

const mod = process.platform === 'darwin' ? 'Meta' : 'Control'

test('resizes only script text while preserving draft content, selection and undo', async ({ dawn }, info) => {
  const { page, workspace } = dawn
  const file = join(workspace, 'survey.py')
  const initial = '# field notes\nprint(12)'
  const draft = '# field notes\nprint(305)'
  writeFileSync(file, initial)
  await 在项目里开会话(page)
  await 进坞(page, '文件')
  await page.getByRole('button', { name: /^survey\.py/ }).click()
  await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
  const font = () => editor.evaluate(element => Number.parseFloat(getComputedStyle(element).fontSize))
  const ui = () => pane.locator('.code-editor-footer').evaluate(element => getComputedStyle(element).fontSize)
  const before = await font()
  const beforeUi = await ui()
  await replaceEditorSource(editor, draft)
  await editor.evaluate((element, range) => {
    const node = element as HTMLElement & { cmTile: { root: { view: { dispatch: (spec: unknown) => void } } } }
    node.cmTile.root.view.dispatch({ selection: range })
  }, { anchor: draft.indexOf('305'), head: draft.indexOf('305') + 3 })

  const command = async (label: string) => {
    await editor.press(mod + '+Shift+p')
    const input = pane.getByRole('combobox', { name: '筛选编辑命令' })
    await input.fill(label)
    await input.press('Enter')
    await expect(editor).toBeFocused()
  }
  await command('放大编辑字体')
  await command('放大编辑字体')
  await expect.poll(font).toBe(before + 2)
  await expect.poll(ui).toBe(beforeUi)
  await expect(pane.getByText('已选 3 个字符', { exact: true })).toBeVisible()
  await pane.screenshot({ path: info.outputPath('editor-font-size.png') })
  await command('缩小编辑字体')
  await expect.poll(font).toBe(before + 1)
  await command('还原编辑字号')
  await expect.poll(font).toBe(before)
  await expect(editor).toContainText('print(305)')
  await editor.press(mod + '+z')
  await expect(editor).toContainText('print(12)')
  expect(readFileSync(file, 'utf8')).toBe(initial)
})
