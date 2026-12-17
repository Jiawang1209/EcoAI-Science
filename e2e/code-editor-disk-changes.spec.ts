import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { replaceEditorSource } from './code-editor-helpers.js'
import { expect, test, 在项目里开会话, 进坞 } from './fixtures.js'

test('reports an external edit, rejects a stale preview and adopts the reviewed disk version with undo', async ({ dawn }, info) => {
  const { page } = dawn
  const file = join(dawn.workspace, 'sample.py')
  const original = 'print("original data")\n'
  const draft = 'print("unsaved trial")\n'
  const changed = 'print("external update")\n'
  const newest = 'print("latest observations")\n'
  writeFileSync(file, original)
  await 在项目里开会话(page)
  await 进坞(page, '文件')
  await page.getByRole('button', { name: /^sample\.py/ }).click()
  await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
  await expect(editor).toContainText('original data')
  await replaceEditorSource(editor, draft)
  await expect(pane.getByText('磁盘脚本已在外部修改', { exact: true })).toHaveCount(0)
  writeFileSync(file, changed)
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(pane.getByText('磁盘脚本已在外部修改', { exact: true })).toBeVisible()
  await expect(editor).toContainText('unsaved trial')
  const compare = pane.getByRole('button', { name: '对比磁盘版本', exact: true })
  await compare.click()
  const dialog = page.getByRole('dialog', { name: '磁盘版本差异', exact: true })
  await expect(dialog.locator('[data-kind="del"]')).toContainText('unsaved trial')
  await expect(dialog.locator('[data-kind="add"]')).toContainText('external update')
  writeFileSync(file, newest)
  const apply = dialog.getByRole('button', { name: '采用磁盘版本', exact: true })
  await apply.click()
  await expect(dialog.getByRole('alert')).toHaveText('草稿或磁盘版本已变化，请重新对比')
  await dialog.getByRole('button', { name: '取消', exact: true }).click()
  await expect(editor).toContainText('unsaved trial')
  await compare.click()
  await expect(dialog.locator('[data-kind="add"]')).toContainText('latest observations')
  await dialog.screenshot({ path: info.outputPath('disk-comparison.png') })
  await apply.click()
  await expect(dialog).toHaveCount(0)
  await expect(editor).toContainText('latest observations')
  await expect(pane.getByText('已保存', { exact: true })).toBeVisible()
  await expect(pane.getByText('磁盘脚本已在外部修改', { exact: true })).toHaveCount(0)
  await expect(editor).toBeFocused()
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+z' : 'Control+z')
  await expect(editor).toContainText('unsaved trial')
  expect(readFileSync(file, 'utf8')).toBe(newest)
})
