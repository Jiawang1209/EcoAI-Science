import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, 在项目里开会话, 进坞 } from './fixtures.js'
import { replaceEditorSource } from './code-editor-helpers.js'

for (const language of ['python', 'R'] as const) {
  test(language + ' shows viewport indentation, nested brackets and changed lines without modifying the script', async ({ dawn }, info) => {
    const { page, workspace } = dawn
    const name = language === 'R' ? 'field.R' : 'field.py'
    const file = join(workspace, name)
    const indent = language === 'R' ? '  ' : '    '
    const implementation = language === 'R' ? 'value <- (input + c(1, 2)[1]) # []' : 'value = (input + [1, 2][0]) # []'
    const header = language === 'R' ? 'estimate <- function(input) {' : 'def estimate(input):'
    const samples = Array.from({ length: 64 }, (_, n) => indent + '# group ' + n)
    const tail = Array.from({ length: 50 }, (_, n) => '# outside the function ' + n)
    const before = [header, indent + implementation, indent + 'label = "[literal]"', ...samples,
      ...(language === 'R' ? ['  value', '}'] : ['    return value']), ...tail].join('\n')
    writeFileSync(file, before)
    await 在项目里开会话(page)
    await 进坞(page, '文件')
    await page.getByRole('button', { name: /^field\.(?:py|R)\b/ }).click()
    await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
    const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
    const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
    const marks = '[class^="cm-script-bracket-"]'
    const value = editor.locator('.cm-line').filter({ hasText: 'input +' })
    const literal = editor.locator('.cm-line').filter({ hasText: '[literal]' })
    await expect(value.locator(marks)).toHaveCount(6)
    await expect(literal.locator(marks)).toHaveCount(0)
    await expect(value.locator(language === 'R' ? '.cm-script-indent-two' : '.cm-script-indent-four')).toBeVisible()

    const draft = before.replace('group 0', 'different sample')
    await replaceEditorSource(editor, draft)
    await editor.evaluate(element => {
      const node = element as HTMLElement & { cmTile: { root: { view: { dispatch: (spec: unknown) => void } } } }
      node.cmTile.root.view.dispatch({ selection: { anchor: 0 }, scrollIntoView: true })
    })
    await expect(editor.locator('.cm-script-changed')).toHaveText(/different sample/)
    await pane.screenshot({ path: info.outputPath(language + '-display-guides.png') })

    const scroller = pane.locator('.cm-scroller')
    await scroller.evaluate(node => { node.scrollTop = 500 })
    const scope = pane.locator('.cm-script-scope')
    await expect(scope).toBeVisible()
    await expect(scope).toHaveText('estimate')
    await scroller.evaluate(node => { node.scrollTop = node.scrollHeight })
    await expect(scope).toBeHidden()
    expect(readFileSync(file, 'utf8')).toBe(before)
  })
}
