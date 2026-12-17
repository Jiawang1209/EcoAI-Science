import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Page } from '@playwright/test'
import { expect, test, 在项目里开会话, 进坞 } from './fixtures.js'

test.use({ dawnOptions: { realKernels: true } })

async function openScript(page: Page) {
  await 进坞(page, '文件')
  await page.getByRole('button', { name: /^progress\.py\b/ }).click()
  await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
  return page.getByRole('region', { name: '代码编辑区', exact: true })
}

async function openNotes(page: Page) {
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  await pane.getByRole('button', { name: '脚本命令', exact: true }).click()
  const search = pane.getByRole('combobox', { name: '筛选编辑命令', exact: true })
  await search.fill('分析进度')
  await search.press('Enter')
  const dialog = page.getByRole('dialog', { name: '会话分析进度', exact: true })
  await expect(dialog).toBeVisible()
  return { dialog, note: dialog.getByRole('textbox', { name: '分析进度笔记', exact: true }) }
}

test('keeps editor analysis notes local to the conversation across an app restart', async ({ dawn }, info) => {
  const python = process.env.DAWN_TEST_PYTHON
  test.skip(!python, '需要本机 Python 内核')
  test.setTimeout(90_000)
  const { page, workspace } = dawn
  expect((await page.evaluate(path => window.dawn!.invoke('setInterpreter', { language: 'python', path }), python!)).ok)
    .toBe(true)
  writeFileSync(join(workspace, 'progress.py'), [
    'source = "/PRIVATE_PATH/forest.csv"',
    'def fit_model(n): return n',
    'print("PRIVATE_VALUE", fit_model(42))',
  ].join('\n'))
  await 在项目里开会话(page)
  const pane = await openScript(page)
  await pane.getByRole('button', { name: '运行脚本', exact: true }).click()
  await expect(pane.getByRole('region', { name: '运行结果', exact: true })).toContainText('PRIVATE_VALUE 42', { timeout: 20_000 })
  const first = await openNotes(page)
  await expect(first.note).toHaveValue(/progress\.py.*forest\.csv.*fit_model/)
  await expect(first.note).not.toHaveValue(/PRIVATE_PATH|PRIVATE_VALUE/)
  const saved = '核对样点对齐后再比较模型。\n本会话使用森林样本。'
  await first.note.fill(saved)
  await first.dialog.getByRole('button', { name: '记住本次进度', exact: true }).click()
  await expect(first.dialog.getByRole('status')).toHaveText('研究笔记已保存在本机')
  await first.dialog.screenshot({ path: info.outputPath('conversation-analysis-progress.png') })
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: '项目研究笔记', exact: true }).click()
  const workspaceNotes = page.getByRole('dialog', { name: '项目研究笔记', exact: true })
  await expect(workspaceNotes.getByRole('textbox', { name: '分析进度笔记', exact: true })).not.toHaveValue(saved)
  await page.keyboard.press('Escape')

  const reopened = await dawn.重开()
  const project = reopened.locator('.proj-list .proj-item').filter({ hasText: workspace.split('/').at(-1)! })
  await expect(project).toBeVisible()
  if (await project.locator('.proj-session-list .sess-item .row').count() === 0) await project.locator('.row').first().click()
  await project.locator('.proj-session-list .sess-item .row').first().click()
  await openScript(reopened)
  const restored = await openNotes(reopened)
  await expect(restored.note).toHaveValue(saved)
  await reopened.keyboard.press('Escape')
  const draft = reopened.locator('.conversation .composer textarea')
  await draft.fill('已有的对话草稿')
  const insert = await openNotes(reopened)
  await insert.dialog.getByRole('button', { name: '带入分析笔记', exact: true }).click()
  await expect(draft).toHaveValue(/已有的对话草稿[\s\S]*本会话使用森林样本/)
  await expect(reopened.locator('.turns')).not.toContainText('本会话使用森林样本。')

  await 在项目里开会话(reopened)
  await openScript(reopened)
  const other = await openNotes(reopened)
  await expect(other.note).toHaveValue('')
  await other.note.fill('同项目的第二个会话。')
  await other.dialog.getByRole('button', { name: '记住本次进度', exact: true }).click()
  await other.dialog.getByRole('button', { name: '清除本机会话笔记', exact: true }).click()
  await other.dialog.getByRole('button', { name: '确认清除笔记', exact: true }).click()
  await expect(other.note).toHaveValue('')
})
