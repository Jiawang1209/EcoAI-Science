import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { replaceEditorSource } from './code-editor-helpers.js'
import { expect, test, 在项目里开会话, 进坞 } from './fixtures.js'

test.use({ dawnOptions: { realKernels: true } })

for (const language of ['python', 'R'] as const) {
  test(language + ' suggests only variables or fields from the failed script expression', async ({ dawn }, info) => {
    const { page, workspace } = dawn
    const executable = language === 'R' ? process.env.DAWN_TEST_R : process.env.DAWN_TEST_PYTHON
    test.skip(!executable, '需要本机 Python/R 内核')
    const configured = await page.evaluate(args => window.dawn!.invoke('setInterpreter', args), {
      language, path: executable!,
    })
    expect(configured.ok).toBe(true)
    const name = language === 'R' ? 'hints.R' : 'hints.py'
    const path = join(workspace, name)
    const source = language === 'R' ? [
      'frame <- data.frame(soil_moisture = 42)',
      'other <- data.frame(soil_moisturp = 12)',
      'soil_moistury <- 12',
      'measurement <- 42',
      'dplyr::select(frame, soil_moistur)',
    ].join('\n') : [
      'import pandas as pd',
      'frame = pd.DataFrame({"soil_moisture": [42]})',
      'other = pd.DataFrame({"soil_moisturp": [12]})',
      'soil_moistury = 12',
      'measurement = 42',
      'frame[["soil_moistur"]]',
    ].join('\n')
    writeFileSync(path, source)
    await 在项目里开会话(page)
    await 进坞(page, '文件')
    await page.getByRole('button', { name: new RegExp('^' + name.replace('.', '\\.') + '\\b') }).click()
    await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
    const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
    const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
    const output = pane.getByRole('region', { name: '运行结果', exact: true })
    const run = pane.getByRole('button', { name: '运行脚本', exact: true })
    await run.click()
    const field = output.getByText('相近字段名 · soil_moisture', { exact: true })
    await expect(field).toBeVisible({ timeout: 25_000 })
    await expect(output.getByText(/相近变量名/)).toHaveCount(0)
    if (language === 'R') {
      await expect(output.getByRole('button', { name: '转到报错行 L5', exact: true })).toBeVisible()
      await expect(editor.locator('.cm-script-runtime-error')).toHaveText('dplyr::select(frame, soil_moistur)')
    }
    await pane.screenshot({ path: info.outputPath(language + '-runtime-field-hints.png'), animations: 'disabled' })
    await replaceEditorSource(editor, 'print(measuremnt)\n')
    await expect(field).toHaveCount(0)
    await run.click()
    await expect(output.getByText('相近变量名 · measurement', { exact: true })).toBeVisible({ timeout: 25_000 })
    await expect(field).toHaveCount(0)
    expect(readFileSync(path, 'utf8')).toBe(source)
  })
}
