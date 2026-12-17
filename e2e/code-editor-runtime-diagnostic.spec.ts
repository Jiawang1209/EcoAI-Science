import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { replaceEditorSource } from './code-editor-helpers.js'
import { expect, test, 在项目里开会话, 进坞 } from './fixtures.js'

test.use({ dawnOptions: { realKernels: true } })

for (const language of ['python', 'R'] as const) {
  test(language + ' marks and reveals the error in the script selection, then clears outdated locations', async ({ dawn }, info) => {
    const { page, workspace } = dawn
    const executable = language === 'R' ? process.env.DAWN_TEST_R : process.env.DAWN_TEST_PYTHON
    test.skip(!executable, '需要本机 Python/R 内核')
    const configured = await page.evaluate(args => window.dawn!.invoke('setInterpreter', args), {
      language, path: executable!,
    })
    expect(configured.ok).toBe(true)
    const name = language === 'R' ? 'runtime.R' : 'runtime.py'
    const path = join(workspace, name)
    const eol = '\r\n'
    const source = [
      language === 'R' ? 'stop("outside the selection")' : 'raise RuntimeError("outside the selection")',
      '# Measurements',
      language === 'R' ? 'value <- 21' : 'value = 21',
      'print(missing_measurement)',
      '',
    ].join(eol)
    writeFileSync(path, source)
    await 在项目里开会话(page)
    await 进坞(page, '文件')
    await page.getByRole('button', { name: new RegExp('^' + name.replace('.', '\\.') + '\\b') }).click()
    await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
    const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
    const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
    const output = pane.getByRole('region', { name: '运行结果', exact: true })
    await editor.focus()
    await editor.evaluate(el => {
      const view = (el as HTMLElement & { cmTile: { root: { view: {
        state: { doc: { line(n: number): { from: number; to: number } } }
        dispatch(spec: unknown): void
      } } } }).cmTile.root.view
      view.dispatch({ selection: { anchor: view.state.doc.line(3).from, head: view.state.doc.line(4).to } })
    })
    await pane.getByRole('button', { name: '运行选区', exact: true }).click()
    await expect(output).toContainText('missing_measurement', { timeout: 20_000 })
    await expect(output).not.toContainText('outside the selection')
    const jump = output.getByRole('button', { name: '转到报错行 L4', exact: true })
    await expect(jump).toBeVisible()
    await expect(editor.locator('.cm-script-runtime-error')).toHaveText('print(missing_measurement)')
    await jump.click()
    await expect(editor).toBeFocused()
    await expect(pane.getByRole('button', { name: '跳转到行', exact: true })).toHaveText('L4')
    await pane.screenshot({ path: info.outputPath(language + '-runtime-error.png'), animations: 'disabled' })
    await replaceEditorSource(editor, 'print(21)' + eol)
    await expect(jump).toHaveCount(0)
    await expect(editor.locator('.cm-script-runtime-error')).toHaveCount(0)
    expect(readFileSync(path, 'utf8')).toBe(source)
    if (language === 'R') {
      await replaceEditorSource(editor, 'measure <- 21\r\nprint(measure * 2)\r\n')
      await pane.getByRole('button', { name: '运行脚本', exact: true }).click()
      await expect(output.locator('.kout-text')).toContainText(/\b42\b/, { timeout: 20_000 })
      expect(readFileSync(path, 'utf8')).toBe(source)
    }
  })
}
