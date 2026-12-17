import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { replaceEditorSource } from './code-editor-helpers.js'
import { expect, test, 在项目里开会话, 进坞 } from './fixtures.js'

for (const language of ['python', 'R'] as const) {
  test(language + ' previews a real formatter and applies only after review, with undo and CRLF intact', async ({ dawn }, info) => {
    const executable = language === 'R' ? process.env.DAWN_TEST_R : process.env.DAWN_TEST_PYTHON
    test.skip(!process.env.DAWN_TEST_FORMATTERS || !executable, '需要真实解释器和格式化器')
    const { page, workspace } = dawn
    const name = language === 'R' ? 'survey.R' : 'survey.py'
    const path = join(workspace, name)
    const marker = join(workspace, 'formatter-executed-draft.txt')
    const original = (language === 'R' ? [
      'writeLines("ran", ' + JSON.stringify(marker) + ')',
      'estimate<-function(x,y){', '  x+y', '}', 'answer<-estimate(1,2)',
    ] : [
      'from pathlib import Path', 'Path(' + JSON.stringify(marker) + ').touch()',
      'def estimate(x,y):', ' return(x+y)', 'answer=estimate(1,2)',
    ]).join('\r\n') + '\r\n'
    writeFileSync(path, original)
    expect((await page.evaluate(args => window.dawn!.invoke('setInterpreter', args), { language, path: executable! })).ok).toBe(true)
    await 在项目里开会话(page)
    await 进坞(page, '文件')
    await page.getByRole('button', { name: /^survey\.(?:py|R)\b/ }).click()
    await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
    const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
    const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
    const draft = '# analysis draft\r\n' + original
    await replaceEditorSource(editor, draft)
    const code = () => editor.evaluate(element => {
      const node = element as HTMLElement & { cmTile: { root: { view: { state: { sliceDoc: () => string } } } } }
      return node.cmTile.root.view.state.sliceDoc()
    })
    expect(await code()).toBe(draft)
    const mod = process.platform === 'darwin' ? 'Meta' : 'Control'
    const review = page.getByRole('dialog', { name: '脚本格式化差异', exact: true })
    const launch = async () => {
      await editor.press(mod + '+Shift+p')
      const search = pane.getByRole('combobox', { name: '筛选编辑命令' })
      await search.fill('本机格式化预览')
      await search.press('Enter')
      await expect(review).toBeVisible({ timeout: 18000 })
    }
    const formatter = language === 'R' ? 'styler' : 'Ruff'
    const formatted = language === 'R' ? 'answer <- estimate(1, 2)' : 'answer = estimate(1, 2)'
    await launch()
    await expect(review.getByText('脚本格式化差异 · ' + formatter, { exact: true })).toBeVisible()
    await expect(review.locator('[data-kind="add"]').filter({ hasText: formatted })).toBeVisible()
    expect(await code()).toBe(draft)
    await review.getByRole('button', { name: '取消', exact: true }).click()
    expect(await code()).toBe(draft)
    await launch()
    await review.screenshot({ path: info.outputPath(formatter + '-preview.png') })
    await review.getByRole('button', { name: '将格式化应用到草稿', exact: true }).click()
    await expect(review).toHaveCount(0)
    const current = await code()
    expect(current).toContain(formatted)
    expect(current).toContain('\r\n')
    expect(current.replaceAll('\r\n', '')).not.toContain('\n')
    await editor.press(mod + '+z')
    expect(await code()).toBe(draft)
    expect(readFileSync(path, 'utf8')).toBe(original)
    expect(existsSync(marker)).toBe(false)
  })
}
