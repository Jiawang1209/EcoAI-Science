import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Page } from '@playwright/test'
import { replaceEditorSource } from './code-editor-helpers.js'
import { expect, test, 在项目里开会话, 进坞 } from './fixtures.js'

test.use({ dawnOptions: { realKernels: true } })

async function openScript(page: Page) {
  await 进坞(page, '文件')
  await page.getByRole('button', { name: /^trial\.(?:py|R)\b/ }).click()
  await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  return { pane, editor: pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true }) }
}

async function openExperiments(page: Page) {
  await page.getByRole('button', { name: '实验版本', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: '实验版本', exact: true })
  await expect(dialog).toBeVisible()
  return dialog
}

test('persists selected runs and draft snapshots, compares matched metrics and restores without writing', async ({ dawn }, info) => {
  const executable = process.env.DAWN_TEST_PYTHON
  test.skip(!executable, '需要实际 Python 内核')
  test.setTimeout(85_000)
  const file = join(dawn.workspace, 'trial.py')
  const original = '# source on disk\n'
  writeFileSync(file, original)
  const { page } = dawn
  expect((await page.evaluate(path => window.dawn!.invoke('setInterpreter', { language: 'python', path }), executable!)).ok).toBe(true)
  await 在项目里开会话(page)
  const active = await openScript(page)
  const runCode = 'print("metric=0.70")'
  const fullScript = '# paper baseline\n' + runCode + '\n# retained in snapshot'
  await replaceEditorSource(active.editor, fullScript)
  await active.editor.evaluate((el, range) => {
    const node = el as HTMLElement & { cmTile: { root: { view: { dispatch: (spec: unknown) => void } } } }
    node.cmTile.root.view.dispatch({ selection: range })
  }, { anchor: fullScript.indexOf(runCode), head: fullScript.indexOf(runCode) + runCode.length })
  await active.pane.getByRole('button', { name: '运行选区', exact: true }).click()
  await expect(active.pane.locator('.kout-text').filter({ hasText: 'metric=0.70' })).toBeVisible({ timeout: 25000 })

  const current = '# newer analysis draft\nprint(805)'
  await replaceEditorSource(active.editor, current)
  const dialog = await openExperiments(page)
  await dialog.getByLabel('实验来源').selectOption({ index: 1 })
  await dialog.getByLabel('实验名称').fill('Baseline survey')
  await dialog.getByLabel('参数与随机种子').fill('seed=21')
  await dialog.getByLabel('数据版本').fill('plots-v2')
  await dialog.getByLabel('评估划分').fill('holdout')
  await dialog.getByLabel('指标与单位').fill('R²')
  await dialog.getByLabel('指标值').fill('0.70')
  await dialog.getByRole('button', { name: '标记实验' }).click()
  await expect(dialog.locator('summary').filter({ hasText: 'Baseline survey' })).toBeVisible()

  await dialog.getByRole('button', { name: '新增实验记录' }).click()
  await expect(dialog.getByLabel('实验来源')).toHaveValue('')
  await dialog.getByLabel('实验名称').fill('Revised draft')
  await dialog.getByLabel('指标值').fill('0.85')
  await dialog.getByRole('button', { name: '标记实验' }).click()
  await expect(dialog.getByText('最新版本减此版本 0.15', { exact: true })).toBeVisible()

  await dialog.getByRole('button', { name: '新增实验记录' }).click()
  await dialog.getByLabel('实验名称').fill('Other split')
  await dialog.getByLabel('评估划分').fill('training')
  await dialog.getByLabel('指标值').fill('0.99')
  await dialog.getByRole('button', { name: '标记实验' }).click()
  await expect(dialog.getByText('缺少共同评价口径', { exact: true })).toHaveCount(2)
  await dialog.getByRole('button', { name: '关闭实验记录', exact: true }).click()

  await 在项目里开会话(page)
  await openScript(page)
  const other = await openExperiments(page)
  await expect(other.getByLabel('实验来源')).toBeVisible()
  await expect(other.locator('summary')).toHaveCount(0)

  const reopened = await dawn.重开()
  const project = reopened.locator('.proj-list .proj-item').first()
  const sessions = project.locator('.proj-session-list .sess-item .row')
  if (!(await sessions.count())) await project.locator('.row').first().click()
  await expect(sessions).toHaveCount(2)
  await sessions.last().click()
  const reopenedScript = await openScript(reopened)
  await replaceEditorSource(reopenedScript.editor, '# unsaved local follow-up')
  const restored = await openExperiments(reopened)
  await expect(restored.locator('summary')).toHaveCount(3)
  const baseline = restored.locator('details').filter({ has: reopened.locator('summary', { hasText: 'Baseline survey' }) })
  await baseline.locator('summary').click()
  await expect(baseline.getByLabel('实验输出摘要')).toContainText('metric=0.70')
  await expect(baseline.getByText('seed=21', { exact: true })).toBeVisible()
  await restored.screenshot({ path: info.outputPath('experiments.png') })
  await baseline.getByRole('button', { name: '从实验新建草稿' }).click()
  await expect(reopenedScript.editor).toContainText('paper baseline')
  await expect(reopenedScript.editor).toContainText('retained in snapshot')
  await expect(reopenedScript.pane.getByRole('textbox', { name: '脚本保存路径' })).toBeVisible()
  expect(readFileSync(file, 'utf8')).toBe(original)
  await reopenedScript.pane.getByRole('button', { name: '收起代码编辑区', exact: true }).click()
  const openedAgain = await openScript(reopened)
  await expect(openedAgain.editor).toContainText('unsaved local follow-up')
  const removal = await openExperiments(reopened)
  const removes = removal.locator('details').filter({ has: reopened.locator('summary', { hasText: 'Other split' }) })
  await removes.locator('summary').click()
  await removes.getByRole('button', { name: '移除实验版本' }).click()
  await removes.getByRole('button', { name: '确认移除此记录' }).click()
  await expect(removal.locator('summary')).toHaveCount(2)
  await expect(removal.getByText('最新版本减此版本 0.15', { exact: true })).toBeVisible()
})

test('retains a real R execution reference with its console summary and plot', async ({ dawn }) => {
  const executable = process.env.DAWN_TEST_R
  test.skip(!executable, '需要实际 R 内核')
  const { page } = dawn
  const source = 'print("R trial")\nplot(c(1, 4, 2))\n'
  writeFileSync(join(dawn.workspace, 'trial.R'), source)
  expect((await page.evaluate(path => window.dawn!.invoke('setInterpreter', { language: 'R', path }), executable!)).ok).toBe(true)
  await 在项目里开会话(page)
  const { pane } = await openScript(page)
  await pane.getByRole('button', { name: '运行脚本', exact: true }).click()
  await expect(pane.locator('.kernel-plot-gallery img').first()).toBeVisible({ timeout: 25000 })
  const dialog = await openExperiments(page)
  await dialog.getByLabel('实验来源').selectOption({ index: 1 })
  await dialog.getByLabel('实验名称').fill('R run')
  await dialog.getByRole('button', { name: '标记实验' }).click()
  await dialog.locator('summary', { hasText: 'R run' }).click()
  await expect(dialog.getByLabel('实验输出摘要')).toContainText('R trial')
  await expect(dialog.locator('.kernel-plot-gallery img').first()).toBeVisible()
})
