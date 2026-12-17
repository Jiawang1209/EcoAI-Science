import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, 在项目里开会话, 进坞 } from './fixtures.js'

test.use({ dawnOptions: { realKernels: true } })

for (const language of ['python', 'R'] as const) {
  test(language + ' shows a local signature inside the call and closes it outside', async ({ dawn }, info) => {
    const { page, workspace } = dawn
    const executable = language === 'R' ? process.env.DAWN_TEST_R : process.env.DAWN_TEST_PYTHON
    test.skip(!executable, '需要本机 Python/R 内核')
    expect((await page.evaluate(args => window.dawn!.invoke('setInterpreter', args), { language, path: executable! })).ok).toBe(true)
    const filename = language === 'R' ? 'signature.R' : 'signature.py'
    const path = join(workspace, filename)
    const text = (language === 'R' ? 'measure <- function(value, factor=2) value * factor\n' :
      'def measure(value, factor=2):\n    return value * factor\n') + 'print(measure(21))\n'
    writeFileSync(path, text)
    await 在项目里开会话(page)
    await 进坞(page, '文件')
    await page.getByRole('button', { name: new RegExp('^' + filename.replace('.', '\\.') + '\\b') }).click()
    await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
    const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
    const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
    const tooltip = pane.getByRole('tooltip', { name: '函数参数', exact: true })
    await editor.locator('.cm-line').filter({ hasText: 'print(measure(21))' }).click()
    await editor.press('End')
    await editor.press('ArrowLeft')
    await editor.press('ArrowLeft')
    await expect(tooltip).toHaveText('measure(value, factor=2)')
    await pane.screenshot({ path: info.outputPath(language + '-script-signature.png') })
    await pane.getByRole('button', { name: '脚本命令', exact: true }).focus()
    await expect(tooltip).toHaveCount(0)
    await editor.focus()
    await expect(tooltip).toHaveText('measure(value, factor=2)')
    await editor.press('ArrowRight')
    await editor.press('ArrowRight')
    await expect(tooltip).toHaveCount(0)

    await pane.getByRole('button', { name: '运行脚本', exact: true }).click()
    const output = pane.getByRole('region', { name: '运行结果', exact: true })
    await expect(output.locator('.kout-text').filter({ hasText: /\b42\b/ }).first()).toBeVisible({ timeout: 20_000 })
    expect(readFileSync(path, 'utf8')).toBe(text)
  })
}
