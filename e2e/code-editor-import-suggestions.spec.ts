import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Locator } from '@playwright/test'
import { expect, test, 在项目里开会话, 进坞, type DawnFixture } from './fixtures.js'

const mod = process.platform === 'darwin' ? 'Meta' : 'Control'
function source(editor: Locator) {
  return editor.evaluate(el => {
    const node = el as HTMLElement & { cmTile: { root: { view: { state: { sliceDoc: () => string } } } } }
    return node.cmTile.root.view.state.sliceDoc()
  })
}

async function open(dawn: DawnFixture, name: string, text: string) {
  const path = join(dawn.workspace, name)
  writeFileSync(path, text)
  const { page } = dawn
  await 在项目里开会话(page)
  await 进坞(page, '文件')
  await page.getByRole('button', { name: new RegExp('^' + name.replace('.', '\\.') + '\\b') }).click()
  await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
  const review = page.getByRole('dialog', { name: '导入建议', exact: true })
  const launch = async () => {
    await editor.press(mod + '+Shift+p')
    const command = pane.getByRole('combobox', { name: '筛选编辑命令', exact: true })
    await command.fill('导入建议')
    await command.press('Enter')
  }
  return { pane, editor, review, path, launch }
}

test('reviews and undoes Python imports while keeping CRLF and the original file', async ({ dawn }, info) => {
  const original = [
    '#!/usr/bin/env python3', '# coding: utf-8', '"""Survey data."""', 'from __future__ import annotations',
    'import numpy as np', 'record = pd.DataFrame({"value": np.array([1, 2])})', 'plt.plot(record["value"])',
    'note = "sns.histplot(record)"', '',
  ].join('\r\n')
  const { pane, editor, review, path, launch } = await open(dawn, 'survey.py', original)
  await launch()
  await expect(review).toBeVisible()
  await expect(review.locator('[data-kind="add"]')).toHaveCount(2)
  await expect(review.locator('[data-kind="add"]').nth(0)).toContainText('import pandas as pd')
  await expect(review.locator('[data-kind="add"]').nth(1)).toContainText('import matplotlib.pyplot as plt')
  expect(await source(editor)).toBe(original)
  await review.screenshot({ path: info.outputPath('python-import-review.png') })
  await review.getByRole('button', { name: '将导入添加到草稿', exact: true }).click()
  const after = original.replace('import numpy as np', 'import pandas as pd\r\nimport matplotlib.pyplot as plt\r\nimport numpy as np')
  await expect.poll(() => source(editor)).toBe(after)
  expect(readFileSync(path, 'utf8')).toBe(original)
  if (process.env.DAWN_TEST_PYTHON) execFileSync(process.env.DAWN_TEST_PYTHON, ['-c', 'import sys; compile(sys.stdin.buffer.read(), "survey.py", "exec")'], { input: after })
  await launch()
  await expect(pane.getByRole('status').filter({ hasText: '没有可建议的常用导入' })).toBeVisible()
  await editor.press(mod + '+z')
  expect(await source(editor)).toBe(original)
})

test('rejects a stale R preview and inserts only the remaining package on retry', async ({ dawn }, info) => {
  const original = [
    '#!/usr/bin/env Rscript', '# 样地统计', 'library("dplyr", quietly = TRUE)', 'delta <- dplyr::mutate(data)',
    'plot <- ggplot(delta, aes(x))', 'features <- st_read("plots.gpkg")', '',
  ].join('\n')
  const { editor, review, path, launch } = await open(dawn, 'survey.R', original)
  await launch()
  await expect(review.locator('[data-kind="add"]')).toHaveCount(2)
  await expect(review.getByText('library(ggplot2)', { exact: true })).toBeVisible()
  await expect(review.getByText('library(sf)', { exact: true })).toBeVisible()
  await editor.evaluate(el => {
    const node = el as HTMLElement & { cmTile: { root: { view: {
      state: { doc: { line: (n: number) => { from: number } } }; dispatch: (spec: unknown) => void
    } } } }
    const view = node.cmTile.root.view
    view.dispatch({ changes: { from: view.state.doc.line(3).from, insert: "require('sf')\n" } })
  })
  await review.getByRole('button', { name: '将导入添加到草稿', exact: true }).click()
  await expect(review.getByRole('alert')).toHaveText('草稿已变化，请重新生成导入建议')
  await review.getByRole('button', { name: '取消', exact: true }).click()
  await launch()
  await expect(review.locator('[data-kind="add"]')).toHaveCount(1)
  await expect(review.getByText('library(ggplot2)', { exact: true })).toBeVisible()
  await review.screenshot({ path: info.outputPath('r-import-review.png') })
  const manual = original.replace('library("dplyr"', "require('sf')\nlibrary(\"dplyr\"")
  await review.getByRole('button', { name: '将导入添加到草稿', exact: true }).click()
  const after = manual.replace("require('sf')", "library(ggplot2)\nrequire('sf')")
  expect(await source(editor)).toBe(after)
  if (process.env.DAWN_TEST_R) execFileSync(process.env.DAWN_TEST_R, ['--vanilla', '--slave', '-e', "invisible(parse(file='stdin'))"], { input: after })
  await editor.press(mod + '+z')
  expect(await source(editor)).toBe(manual)
  expect(readFileSync(path, 'utf8')).toBe(original)
})
