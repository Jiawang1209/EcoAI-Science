import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { replaceEditorSource } from './code-editor-helpers.js'
import { expect, test, 在项目里开会话, 进坞 } from './fixtures.js'

const mod = process.platform === 'darwin' ? 'Meta' : 'Control'

test('uses the script palette, outline and project search without discarding the current draft', async ({ dawn }, info) => {
  const { page, workspace } = dawn
  const source = join(workspace, 'survey.py')
  const before = 'def estimate(value):\n    return value * 2\n\nresult = estimate(4)\n'
  writeFileSync(source, before)
  writeFileSync(join(workspace, 'helper.R'), 'estimate <- function(value) {\n  value * 2\n}\n')
  writeFileSync(join(workspace, 'helper.csv'), 'sample,site\n3,A\n')
  await 在项目里开会话(page)
  await 进坞(page, '文件')
  await page.getByRole('button', { name: /^survey\.py/ }).click()
  await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
  const palette = pane.getByRole('region', { name: '脚本操作面板', exact: true })
  const query = palette.getByRole('combobox', { name: '筛选编辑命令' })
  const launch = async (filter: string) => {
    await editor.press(mod + '+Shift+p')
    await expect(query).toBeFocused()
    await query.fill(filter)
  }
  const choose = async (label: string) => {
    await launch(label)
    await query.press('Enter')
    await expect(palette).toHaveCount(0)
  }

  await choose('折起全部代码块')
  await expect(pane.locator('.cm-foldPlaceholder')).toHaveCount(1)
  await launch('全部代码块')
  await query.press('ArrowDown')
  await expect(palette.getByRole('option', { name: '展开全部代码块', selected: true })).toBeVisible()
  await query.press('Enter')
  await expect(editor).toContainText('return value')
  await launch('没有此命令')
  await expect(palette.getByRole('status')).toHaveText('没有匹配的编辑命令')
  await query.press('Escape')
  await expect(editor).toBeFocused()

  const unsaved = before.replace('estimate(4)', 'estimate(12)')
  await replaceEditorSource(editor, unsaved)
  await launch('代码大纲')
  await palette.getByRole('option', { name: '代码大纲' }).click()
  const outline = pane.getByRole('region', { name: '脚本符号列表', exact: true })
  await expect(outline.getByRole('button', { name: 'estimate · L1' })).toBeVisible()
  await outline.getByRole('button', { name: 'result · L4' }).click()
  await expect(pane.getByRole('button', { name: '跳转到行', exact: true })).toHaveText('L4')
  await expect(editor).toBeFocused()
  await editor.press('End')
  await page.keyboard.insertText(' # edited')
  await editor.press('ArrowUp')
  await choose('上次编辑行')
  await expect(pane.getByRole('button', { name: '跳转到行', exact: true })).toHaveText('L4')

  await editor.press(mod + '+p')
  const finder = pane.getByRole('region', { name: '项目脚本搜索', exact: true })
  const file = finder.getByRole('textbox', { name: '查找项目脚本名' })
  await expect(file).toBeFocused()
  await file.fill('helper')
  await file.press('Enter')
  await expect(finder.getByRole('button', { name: 'helper.csv' })).toHaveCount(0)
  await finder.getByRole('button', { name: 'helper.R', exact: true }).click()
  await expect(editor).toContainText('estimate <- function')
  await choose('代码大纲')
  await expect(outline.getByRole('button', { name: 'estimate · L1' })).toBeVisible()
  await outline.getByRole('button', { name: '取消', exact: true }).click()
  await choose('收起当前标签')
  await expect(editor).toContainText('estimate(12)')
  await choose('重开标签 helper.R')
  await expect(editor).toContainText('estimate <- function')
  await pane.locator('.code-script-tab-list').getByRole('button', { name: /survey\.py/ }).click()
  await expect(editor).toContainText('estimate(12)')
  await expect(editor).toContainText('# edited')
  expect(readFileSync(source, 'utf8')).toBe(before)
  await pane.getByRole('button', { name: '脚本命令', exact: true }).click()
  await expect(palette).toBeVisible()
  await pane.screenshot({ path: info.outputPath('script-commands.png') })
  await query.press('Escape')
  await page.getByPlaceholder(/输入问题/).press(mod + '+p')
  await expect(page.getByRole('complementary', { name: '文件' })).toBeVisible()
})
