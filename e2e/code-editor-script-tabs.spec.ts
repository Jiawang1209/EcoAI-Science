import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { replaceEditorSource } from './code-editor-helpers.js'
import { expect, test, 在项目里开会话, 进坞 } from './fixtures.js'

test('moves, pins, hides and reopens script tabs without losing any edits', async ({ dawn }, info) => {
  const { page } = dawn
  const file = join(dawn.workspace, 'survey.py')
  const original = 'print("disk baseline")\n'
  writeFileSync(file, original)
  await 在项目里开会话(page)
  await 进坞(page, '文件')
  await page.getByRole('button', { name: /^survey\.py/ }).click()
  await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
  const tabs = pane.getByRole('region', { name: '脚本标签', exact: true })
  const manage = tabs.getByRole('button', { name: '管理脚本标签' })
  const showSettings = async () => {
    if (await manage.getAttribute('aria-expanded') === 'false') await manage.click()
  }
  const create = async (content: string) => {
    await showSettings()
    await tabs.getByRole('button', { name: '另建脚本草稿' }).click()
    await expect(editor).toBeEmpty()
    await replaceEditorSource(editor, content)
  }
  await replaceEditorSource(editor, 'print("unsaved survey")')
  await create('print("first working draft")')
  await create('print("second working draft")')
  const rail = tabs.locator('.code-script-tab-list')
  const labels = rail.locator('.code-script-tab-name')
  const first = rail.getByRole('button', { name: /未命名脚本 2/ })
  const second = rail.getByRole('button', { name: /未命名脚本 3/ })
  await expect(labels).toHaveText(['survey.py', '未命名脚本 2', '未命名脚本 3'])
  await showSettings()
  await tabs.getByRole('button', { name: '向前移动当前标签' }).click()
  await expect(labels).toHaveText(['survey.py', '未命名脚本 3', '未命名脚本 2'])
  await second.dragTo(first)
  await expect(labels).toHaveText(['survey.py', '未命名脚本 2', '未命名脚本 3'])
  await tabs.getByRole('button', { name: '固定当前标签', exact: true }).click()
  await expect(labels).toHaveText(['未命名脚本 3', 'survey.py', '未命名脚本 2'])
  const hide = tabs.getByRole('button', { name: '收起当前标签' })
  await expect(hide).toBeDisabled()
  await tabs.getByRole('button', { name: '解除标签固定', exact: true }).click()
  await hide.click()
  await expect(second).toHaveCount(0)
  await pane.getByRole('button', { name: '收起代码编辑区', exact: true }).click()
  await 进坞(page, '文件')
  await page.getByRole('button', { name: /^survey\.py/ }).click()
  await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
  await showSettings()
  await expect(second).toHaveCount(0)
  await tabs.getByRole('button', { name: '重开标签 未命名脚本 3' }).click()
  await expect(second).toHaveAttribute('aria-pressed', 'true')
  await expect(editor).toContainText('second working draft')
  await first.click()
  await expect(editor).toContainText('first working draft')
  await rail.getByRole('button', { name: /survey\.py/ }).click()
  await expect(editor).toContainText('unsaved survey')
  expect(readFileSync(file, 'utf8')).toBe(original)
  await pane.screenshot({ path: info.outputPath('script-tabs.png') })
})
