import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test, expect, 在项目里开会话 } from './fixtures.js'
import { replaceEditorSource } from './code-editor-helpers.js'

for (const language of ['python', 'R']) {
  test.describe('local verification setup for ' + language, () => {
    test.use({ dawnOptions: { reply: '```' + language + '\nprint(1)\n```' } })
    test('requires a saved and unchanged file and stops at the options page', async ({ dawn }) => {
      const { page } = dawn
      await 在项目里开会话(page)
      await page.locator('main.main textarea.composer-field').fill('审查脚本')
      await page.getByRole('button', { name: '发送', exact: true }).click()
      await page.getByRole('button', { name: '在旁边编辑', exact: true }).click()
      const pane = page.getByRole('region', { name: '代码编辑区' })
      const verify = pane.getByRole('button', { name: '准备独立验证' })
      await expect(verify).toBeDisabled()
      const name = language === 'R' ? 'check.R' : 'check.py'
      const disk = join(dawn.workspace, name)
      await pane.getByLabel('脚本保存路径').fill(name)
      await pane.getByRole('button', { name: '保存脚本' }).click()
      await expect(verify).toBeEnabled()
      const original = readFileSync(disk, 'utf8')
      const editor = pane.getByRole('textbox', { name: '脚本代码编辑器' })
      await replaceEditorSource(editor, 'print(2)')
      await expect(verify).toBeDisabled()
      await replaceEditorSource(editor, original)
      await verify.click()
      await expect(page.getByRole('button', { name: '整理并准备验证' })).toBeVisible()
      expect(readFileSync(disk, 'utf8')).toBe(original)
      await page.getByRole('button', { name: '切换 IDE', exact: true }).click()
      writeFileSync(disk, 'print(3)')
      await verify.click()
      await expect(pane.getByText('磁盘文件有变化或无法访问')).toBeVisible()
      expect(readFileSync(disk, 'utf8')).toBe('print(3)')
    })
  })
}
