import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, 在项目里开会话 } from './fixtures.js'
import { replaceEditorSource } from './code-editor-helpers.js'

for (const language of ['python', 'R'] as const) {
  test.describe(language + ' interpreter analysis', () => {
    const fence = String.fromCharCode(96).repeat(3)
    test.use({ dawnOptions: { reply: fence + language + '\nprint(0)\n' + fence, realKernels: true } })
    test('analyzes the unsaved draft in the configured interpreter and jumps to the source', async ({ dawn }, info) => {
      const bin = language === 'R' ? process.env.DAWN_TEST_R : process.env.DAWN_TEST_PYTHON
      test.skip(!bin, '需要实际配置的解释器')
      const { page, workspace } = dawn
      const marker = join(workspace, 'was-executed.txt')
      const helper = join(workspace, 'helper.py')
      if (language === 'python') {
        writeFileSync(helper, 'from pathlib import Path\nPath(' + JSON.stringify(marker) + ').touch()\n\ndef double(value):\n    return value * 2\n')
      }
      const configured = await page.evaluate(args => window.dawn!.invoke('setInterpreter', args), { language, path: bin! })
      expect(configured.ok).toBe(true)
      await 在项目里开会话(page)
      await page.getByPlaceholder(/输入问题/).fill('打开解释器分析的测试草稿')
      await page.getByRole('button', { name: '发送', exact: true }).click()
      await page.getByRole('button', { name: '在旁边编辑', exact: true }).click()
      const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
      const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
      if (language === 'R') {
        await replaceEditorSource(editor, 'writeLines("ran", ' + JSON.stringify(marker) + ')\nx <- )')
        await pane.getByRole('button', { name: '解释器分析', exact: true }).click({ timeout: 6000 })
        const analysis = pane.getByRole('region', { name: '解释器分析结果', exact: true })
        await expect(analysis.getByText('R parse', { exact: true })).toBeVisible()
        const diagnostic = analysis.getByRole('button', { name: /^L2\b/ })
        await expect(diagnostic).toBeVisible()
        await pane.screenshot({ path: info.outputPath('r-parser.png') })
        await diagnostic.click()
        await expect(editor).toBeFocused()
        expect(existsSync(marker)).toBe(false)
        const corrected = 'double <- function(value) value * 2\n\tresult <- double(42)'
        await replaceEditorSource(editor, corrected)
        await expect(analysis).toHaveCount(1)
        await expect(analysis.getByText('R parse', { exact: true })).toHaveCount(0)
        await expect(analysis.getByText('草稿已更新，请重新分析', { exact: true })).toBeVisible()
        await editor.evaluate((el, offset) => {
          const node = el as HTMLElement & { cmTile: { root: { view: { dispatch: (change: unknown) => void } } } }
          node.cmTile.root.view.dispatch({ selection: { anchor: offset } })
        }, corrected.lastIndexOf('double') + 2)
        await analysis.getByRole('button', { name: '重新分析草稿', exact: true }).click()
        await expect(analysis.getByText('function(value)', { exact: true })).toBeVisible()
        await analysis.getByRole('region', { name: '符号定义', exact: true }).getByRole('button', { name: /^L1\b/ }).click()
        await expect(pane.getByRole('button', { name: '跳转到行', exact: true })).toHaveText('L1')
      } else {
        const draft = 'from helper import double\nresult = double(42)'
        await replaceEditorSource(editor, draft)
        await editor.evaluate((el, offset) => {
          const node = el as HTMLElement & { cmTile: { root: { view: { dispatch: (change: unknown) => void } } } }
          node.cmTile.root.view.dispatch({ selection: { anchor: offset } })
        }, draft.lastIndexOf('double') + 2)
        await pane.getByRole('button', { name: '解释器分析', exact: true }).click({ timeout: 6000 })
        const analysis = pane.getByRole('region', { name: '解释器分析结果', exact: true })
        await expect(analysis.getByText(/^Jedi /)).toBeVisible()
        await expect(analysis.getByRole('button', { name: /helper\.py.*L4/ }).first()).toBeVisible()
        await pane.screenshot({ path: info.outputPath('python-jedi.png') })
        await analysis.getByRole('button', { name: /helper\.py.*L4/ }).first().click()
        await expect(pane.locator('.code-editor-name')).toContainText('helper.py')
        await expect(editor).toContainText('def double')
        await expect(pane.getByRole('button', { name: '跳转到行', exact: true })).toHaveText('L4')
        expect(existsSync(marker)).toBe(false)
      }
    })
  })
}
