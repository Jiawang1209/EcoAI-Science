import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { replaceEditorSource } from './code-editor-helpers.js'
import { expect, test, 在项目里开会话, 进坞 } from './fixtures.js'

test.use({ dawnOptions: { realKernels: true } })

for (const language of ['python', 'R'] as const) {
  test(language + ' previews the named object in an idle shared kernel and refreshes after running a new draft', async ({ dawn }, info) => {
    const { page, workspace } = dawn
    const interpreter = language === 'R' ? process.env.DAWN_TEST_R : process.env.DAWN_TEST_PYTHON
    test.skip(!interpreter, '需要本机 Python/R 内核')
    expect((await page.evaluate(args => window.dawn!.invoke('setInterpreter', args), { language, path: interpreter! })).ok).toBe(true)
    const name = language === 'R' ? '样点.数据' : 'survey_result'
    const assign = (field: string) => language === 'R' ? `${name} <- data.frame(${field}=42)\n` : `${name} = {"${field}": 42}\n`
    const initial = assign('season') + 'print(42)\n'
    const filename = language === 'R' ? 'objects.R' : 'objects.py'
    const path = join(workspace, filename)
    writeFileSync(path, initial)
    await 在项目里开会话(page)
    await 进坞(page, '文件')
    await page.getByRole('button', { name: new RegExp('^' + filename.replace('.', '\\.') + '\\b') }).click()
    await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
    const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
    const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
    const tooltip = pane.getByRole('tooltip', { name: '内核对象预览', exact: true })
    const run = pane.getByRole('button', { name: '运行脚本', exact: true })
    const result = pane.getByRole('region', { name: '运行结果', exact: true }).locator('.kout-text')

    await run.click()
    await expect(result).toHaveText(/\b42\b/, { timeout: 20_000 })
    await replaceEditorSource(editor, name + '\n')
    await editor.locator('.cm-line').first().hover({ position: { x: 26, y: 8 } })
    await expect(tooltip).toContainText(name, { timeout: 12_000 })
    await expect(tooltip).toContainText(language === 'R' ? 'data.frame · 1x1' : 'dict · 1')
    await expect(tooltip).toContainText('season')
    await expect(result).toHaveCount(1)
    await pane.screenshot({ path: info.outputPath(language + '-kernel-object-preview.png') })

    await replaceEditorSource(editor, assign('moisture') + 'print(43)\n')
    await expect(tooltip).toHaveCount(0)
    await run.click()
    await expect(result).toHaveText(/\b43\b/, { timeout: 20_000 })
    await replaceEditorSource(editor, name + '\n')
    await editor.locator('.cm-line').first().hover({ position: { x: 39, y: 9 } })
    await expect(tooltip).toContainText('moisture')
    await expect(tooltip).not.toContainText('season')
    expect(readFileSync(path, 'utf8')).toBe(initial)
  })
}
