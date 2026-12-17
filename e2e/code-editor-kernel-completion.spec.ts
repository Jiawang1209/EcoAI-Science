import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { replaceEditorSource } from './code-editor-helpers.js'
import { expect, test, 在项目里开会话, 进坞 } from './fixtures.js'

test.use({ dawnOptions: { realKernels: true } })

for (const language of ['python', 'R'] as const) {
  test(language + ' completes live names and fields, inserts the language-specific spelling, and runs it', async ({ dawn }, info) => {
    const { page, workspace } = dawn
    const interpreter = language === 'R' ? process.env.DAWN_TEST_R : process.env.DAWN_TEST_PYTHON
    test.skip(!interpreter, '需要本机 Python/R 内核')
    expect((await page.evaluate(args => window.dawn!.invoke('setInterpreter', args), { language, path: interpreter! })).ok).toBe(true)
    const filename = language === 'R' ? 'completion.R' : 'completion.py'
    const path = join(workspace, filename)
    const text = language === 'R' ?
      'alpha_value <- 21\nfor (i in 1:420) assign(paste0("bulk_", i), i)\nsurvey <- data.frame("soil moisture" = 42, check.names = FALSE)\nprint(21)\n' :
      'import math\nalpha_value = 21\nfor i in range(420): globals()["bulk_" + str(i)] = i\nsurvey = {"soil moisture": 42}\nprint(21)\n'
    writeFileSync(path, text)
    await 在项目里开会话(page)
    await 进坞(page, '文件')
    await page.getByRole('button', { name: new RegExp('^' + filename.replace('.', '\\.') + '\\b') }).click()
    await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
    const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
    const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
    const run = pane.getByRole('button', { name: '运行脚本', exact: true })
    const output = pane.getByRole('region', { name: '运行结果', exact: true }).locator('.kout-text')
    const option = (name: string) => pane.locator('.cm-tooltip-autocomplete:not(.cm-tooltip-autocomplete-disabled)')
      .getByRole('option').filter({ has: page.locator('.cm-completionLabel', { hasText: new RegExp('^' + name + '$') }) })

    await run.click()
    await expect(output).toHaveText(/\b21\b/, { timeout: 20_000 })
    await replaceEditorSource(editor, 'alpha_va')
    await editor.press('Control+Space')
    await expect(option('alpha_value')).toBeVisible()

    await replaceEditorSource(editor, language === 'R' ? 'stats::med' : 'math.sq')
    await editor.press('Control+Space')
    await expect(option(language === 'R' ? 'median' : 'sqrt')).toBeVisible()

    await replaceEditorSource(editor, language === 'R' ? 'print(survey$)' : 'print(survey[""])')
    for (let count = 0; count < (language === 'R' ? 1 : 3); count++) await editor.press('ArrowLeft')
    await page.keyboard.type('so')
    await expect(option('soil moisture')).toBeVisible()
    await page.keyboard.type('il')
    await expect(option('soil moisture')).toBeVisible()
    await pane.screenshot({ path: info.outputPath(language + '-kernel-field-completion.png') })
    await editor.press('Tab')
    await expect(editor).toHaveText(language === 'R' ? "print(survey$`soil moisture`)" : 'print(survey["soil moisture"])')
    await run.click()
    await expect(output).toHaveText(/\b42\b/, { timeout: 20_000 })
    expect(readFileSync(path, 'utf8')).toBe(text)
  })
}
