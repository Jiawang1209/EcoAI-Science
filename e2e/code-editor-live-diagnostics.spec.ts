import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, 在项目里开会话, 进坞 } from './fixtures.js'
import { replaceEditorSource } from './code-editor-helpers.js'

test.use({ dawnOptions: { realKernels: true } })

for (const language of ['python', 'R'] as const) {
  test(language + ' updates draft diagnostics without running the code, then clears them after an edit', async ({ dawn }, info) => {
    const { page, workspace } = dawn
    const executable = language === 'R' ? process.env.DAWN_TEST_R : process.env.DAWN_TEST_PYTHON
    test.skip(!executable, '需要本机 Python/R 内核')
    expect((await page.evaluate(args => window.dawn!.invoke('setInterpreter', args), { language, path: executable! })).ok).toBe(true)
    const filename = language === 'R' ? 'diagnostics.R' : 'diagnostics.py'
    const path = join(workspace, filename)
    const invalid = 'print(kernel_result)\nprint(] )\n'
    writeFileSync(path, invalid)
    await 在项目里开会话(page)
    await 进坞(page, '文件')
    await page.getByRole('button', { name: new RegExp('^' + filename.replace('.', '\\.') + '\\b') }).click()
    await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
    const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
    const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
    const syntax = editor.locator('[data-diagnostic="syntax"]')
    const name = editor.locator('[data-diagnostic="name"]')
    await expect(syntax).toHaveText('print(] )')
    await expect(syntax).toHaveAttribute('title', '可能存在语法错误或未闭合表达式')
    await expect(name).toHaveText('print(kernel_result)')
    await expect(name).toHaveAttribute('title', '当前稿未找到定义，请确认内核中已有此名称')
    const output = pane.getByRole('region', { name: '运行结果', exact: true })
    await expect(output).toHaveCount(0)
    await pane.screenshot({ path: info.outputPath(language + '-diagnostics.png') })

    const fixed = 'kernel_result = 42\nprint(kernel_result)\n'
    await replaceEditorSource(editor, fixed + 'print(other_runtime_value)\n')
    await expect(name).toHaveText('print(other_runtime_value)')
    await expect(syntax).toHaveCount(0)
    await replaceEditorSource(editor, fixed)
    await pane.getByRole('button', { name: '运行脚本', exact: true }).click()
    await expect(output.locator('.kout-text').filter({ hasText: /\b42\b/ }).first()).toBeVisible({ timeout: 20_000 })
    await expect(editor.locator('[data-diagnostic]')).toHaveCount(0)
    expect(readFileSync(path, 'utf8')).toBe(invalid)
  })
}
