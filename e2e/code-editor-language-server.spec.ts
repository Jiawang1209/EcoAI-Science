import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, 在项目里开会话 } from './fixtures.js'
import { replaceEditorSource } from './code-editor-helpers.js'

for (const language of ['python', 'R'] as const) {
  test.describe(language + ' language server', () => {
    const fence = String.fromCharCode(96).repeat(3)
    test.use({ dawnOptions: { reply: fence + language + '\nprint(0)\n' + fence, realKernels: true } })
    test('analyzes an unsaved draft and returns language-server diagnostics and symbols', async ({ dawn }, info) => {
      const executable = language === 'R' ? process.env.DAWN_TEST_R : process.env.DAWN_TEST_PYTHON
      test.skip(!process.env.DAWN_TEST_LSP || !executable, '需要实际配置语言服务器与解释器')
      test.setTimeout(55_000)
      const { page, workspace } = dawn
      const marker = join(workspace, 'language-server-executed.txt')
      if (language === 'python') {
        writeFileSync(join(workspace, 'helper.py'), [
          'from pathlib import Path',
          'Path(' + JSON.stringify(marker) + ').touch()',
          '',
          'def double(value: int) -> int:',
          '    """Multiply by two."""',
          '    return value * 2',
        ].join('\n'))
      }
      const configured = await page.evaluate(args => window.dawn!.invoke('setInterpreter', args), { language, path: executable! })
      expect(configured.ok).toBe(true)
      await 在项目里开会话(page)
      await page.getByPlaceholder(/输入问题/).fill('打开语言服务器的测试草稿')
      await page.getByRole('button', { name: '发送', exact: true }).click()
      await page.getByRole('button', { name: '在旁边编辑', exact: true }).click()
      const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
      const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
      const moveCursor = (offset: number) => editor.evaluate((element, anchor) => {
        const node = element as HTMLElement & { cmTile: { root: { view: { dispatch: (change: unknown) => void } } } }
        node.cmTile.root.view.dispatch({ selection: { anchor } })
      }, offset)
      await pane.getByRole('button', { name: '解释器分析', exact: true }).click()
      const panel = pane.getByRole('region', { name: '解释器分析结果', exact: true })
      const analyze = panel.getByRole('button', { name: '语言服务器分析', exact: true })
      if (language === 'R') {
        await replaceEditorSource(editor, 'writeLines("ran", ' + JSON.stringify(marker) + ')\nx <- )')
        await analyze.click()
        await expect(panel.getByText('R languageserver', { exact: true })).toBeVisible({ timeout: 18000 })
        const diagnostics = panel.getByRole('region', { name: '解析诊断' })
        await diagnostics.getByRole('button', { name: /^L2\b/ }).first().click()
        await expect(pane.getByRole('button', { name: '跳转到行', exact: true })).toHaveText('L2')
        const source = 'double <- function(value) value * 2\nresult <- double(42)'
        await replaceEditorSource(editor, source)
        await moveCursor(source.lastIndexOf('double') + 3)
        await analyze.click()
        await expect(panel.getByText(/double\(value\)/)).toBeVisible()
        const references = panel.getByRole('region', { name: '符号引用' })
        await references.getByRole('button', { name: 'L1', exact: true }).click()
        await expect(pane.getByRole('button', { name: '跳转到行', exact: true })).toHaveText('L1')
        await pane.screenshot({ path: info.outputPath('r-language-server.png') })
        const call = 'stats::lm('
        await replaceEditorSource(editor, call)
        await moveCursor(call.length)
        await analyze.click()
        await expect(panel.locator('code').filter({ hasText: /lm\(formula, data/ })).toBeVisible({ timeout: 18000 })
      } else {
        const incomplete = 'from helper import double\ndoub'
        await replaceEditorSource(editor, incomplete)
        await moveCursor(incomplete.length)
        await analyze.click()
        const completion = panel.getByRole('button', { name: 'double', exact: true })
        await expect(completion).toBeVisible({ timeout: 18000 })
        await moveCursor(incomplete.length - 1)
        await completion.click()
        await expect(panel.getByRole('alert')).toHaveText('请在新的光标位置重新分析')
        await moveCursor(incomplete.length)
        await completion.click()
        await expect.poll(() => editor.innerText()).toMatch(/\ndouble$/)
        await expect(editor).toBeFocused()
        const source = 'from helper import double\nresult: str = double(42)'
        await replaceEditorSource(editor, source)
        await moveCursor(source.lastIndexOf('double') + 2)
        await analyze.click()
        await expect(panel.getByText('Pyright', { exact: true })).toBeVisible({ timeout: 18000 })
        await expect(panel.getByRole('region', { name: '解析诊断' })).toContainText('is not assignable')
        await expect(panel.getByText(/Multiply by two/)).toBeVisible()
        await pane.screenshot({ path: info.outputPath('pyright.png') })
        const definitions = panel.getByRole('region', { name: '符号定义' })
        await definitions.getByRole('button', { name: /helper\.py.*L4/ }).click()
        await expect(editor).toContainText('def double(value: int)')
        await expect(pane.getByRole('button', { name: '跳转到行', exact: true })).toHaveText('L4')
      }
      expect(existsSync(marker)).toBe(false)
    })
  })
}
