import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Page } from '@playwright/test'
import { replaceEditorSource } from './code-editor-helpers.js'
import { test, expect, 在项目里开会话, 进坞 } from './fixtures.js'

const draft = 'label = "样点🌲"\nprint(label)'

async function openScript(page: Page) {
  await 进坞(page, '文件')
  await page.getByRole('button', { name: /^field\.py/ }).click()
  await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  return { pane, editor: pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true }) }
}

test('compares and restores a local script draft after an application restart', async ({ dawn }) => {
  const file = join(dawn.workspace, 'field.py')
  writeFileSync(file, 'print("original")\n')
  await 在项目里开会话(dawn.page)
  const original = await openScript(dawn.page)
  await expect(original.editor).toContainText('original')
  await replaceEditorSource(original.editor, draft)
  await expect(original.pane.getByRole('button', { name: '草稿版本', exact: true })).toBeVisible({ timeout: 5000 })
  await expect.poll(() => dawn.page.evaluate(async () => {
    if (!(await indexedDB.databases()).some(db => db.name === 'ecoai-script-recovery')) return false
    return new Promise<boolean>((resolve, reject) => {
      const open = indexedDB.open('ecoai-script-recovery')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result
        const txn = db.transaction('drafts')
        const count = txn.objectStore('drafts').count()
        txn.oncomplete = () => { db.close(); resolve(count.result === 1) }
        txn.onabort = () => { db.close(); reject(txn.error) }
      }
    })
  })).toBe(true)

  await 在项目里开会话(dawn.page)
  const sibling = await openScript(dawn.page)
  await sibling.pane.getByRole('button', { name: '草稿版本', exact: true }).click()
  await expect(sibling.pane.getByText('当前会话没有可恢复的副本', { exact: true })).toBeVisible()

  writeFileSync(file, 'print("external update")\n')
  const page = await dawn.重开()
  const project = page.locator('.proj-list .proj-item').first()
  if (!(await project.locator('.proj-session-list .sess-item .row').count())) await project.locator('.row').first().click()
  const sessions = project.locator('.proj-session-list .sess-item .row')
  await expect(sessions).toHaveCount(2)
  await sessions.last().click()

  const active = await openScript(page)
  await expect(active.editor).toContainText('external update')
  await active.pane.getByRole('button', { name: '草稿版本', exact: true }).click()
  await expect(active.pane.getByText('field.py', { exact: true }).last()).toBeVisible()
  await active.pane.getByRole('button', { name: '对比恢复副本', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: '对比恢复副本', exact: true })
  await expect(dialog.locator('[data-kind="del"]')).toContainText('external update')
  await expect(dialog.locator('[data-kind="add"]').first()).toContainText('样点🌲')
  await dialog.getByRole('button', { name: '收起差异预览', exact: true }).click()
  await expect(active.editor).toContainText('external update')
  const exportedCopy = join(dawn.workspace, 'exported-copy.py')
  await dawn.app.evaluate(({ BrowserWindow }, target) => {
    BrowserWindow.getAllWindows()[0]!.webContents.session.once('will-download', (_, item) => item.setSavePath(target))
  }, exportedCopy)
  await active.pane.getByRole('button', { name: '导出恢复副本', exact: true }).click()
  await expect.poll(() => existsSync(exportedCopy) && readFileSync(exportedCopy, 'utf8')).toBe(draft)
  await active.pane.getByRole('button', { name: '恢复为新草稿', exact: true }).click()
  await expect(active.editor).toContainText('样点🌲')
  const saveAs = active.pane.getByRole('textbox', { name: '脚本保存路径', exact: true })
  await expect(saveAs).toHaveValue('field-recovered.py')
  expect(readFileSync(file, 'utf8')).toBe('print("external update")\n')
  expect(existsSync(join(dawn.workspace, 'field-recovered.py'))).toBe(false)

  await active.pane.getByRole('button', { name: '草稿版本', exact: true }).click()
  await active.pane.getByRole('button', { name: '移除恢复副本', exact: true }).click()
  await expect(active.pane.getByText('当前会话没有可恢复的副本', { exact: true })).toBeVisible()

})
