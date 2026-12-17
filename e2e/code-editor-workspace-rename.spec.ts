import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, 在项目里开会话 } from './fixtures.js'
import { replaceEditorSource } from './code-editor-helpers.js'

const fence = String.fromCharCode(96).repeat(3)
test.use({ dawnOptions: { reply: fence + 'python\nprint(0)\n' + fence, realKernels: true } })

test('reviews a Python rename across files and protects changed files before applying it to drafts', async ({ dawn }, info) => {
  const executable = process.env.DAWN_TEST_PYTHON
  test.skip(!executable, '需要实际配置的 Python 和 Jedi')
  test.setTimeout(55_000)
  const { page, workspace } = dawn
  const main = join(workspace, 'analysis.py')
  const helper = join(workspace, 'helper.py')
  const marker = join(workspace, 'rename-executed.txt')
  const helperSource = 'from pathlib import Path\nPath(' + JSON.stringify(marker) + ').touch()\n\ndef double(value):\n    return value * 2\n'
  const script = 'from helper import double\n# double is documented here\noutput = double(6)\n'
  writeFileSync(helper, helperSource)
  const configured = await page.evaluate(path => window.dawn!.invoke('setInterpreter', { language: 'python', path }), executable!)
  expect(configured.ok).toBe(true)
  await 在项目里开会话(page)
  await page.getByPlaceholder(/输入问题/).fill('打开 Python 改名预览')
  await page.getByRole('button', { name: '发送', exact: true }).click()
  await page.getByRole('button', { name: '在旁边编辑', exact: true }).click()
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
  await replaceEditorSource(editor, script)
  await pane.getByRole('button', { name: '解释器分析', exact: true }).click()
  const rename = pane.getByRole('region', { name: '跨文件改名', exact: true })
  const start = rename.getByRole('button', { name: '预览改名差异', exact: true })
  await rename.getByRole('textbox', { name: '符号的新名称' }).fill('scaled')
  await expect(start).toBeDisabled()
  await pane.getByRole('textbox', { name: '脚本保存路径' }).fill('analysis.py')
  const save = pane.getByRole('button', { name: '保存脚本', exact: true })
  await save.click()
  await expect(start).toBeEnabled()
  await editor.evaluate((element, anchor) => {
    const node = element as HTMLElement & { cmTile: { root: { view: { dispatch: (change: unknown) => void } } } }
    node.cmTile.root.view.dispatch({ selection: { anchor } })
  }, script.lastIndexOf('double') + 2)
  await start.click()
  const review = page.getByRole('dialog', { name: '工作区改名差异', exact: true })
  const confirm = review.getByRole('button', { name: '将改名应用到草稿' })
  await expect(review.getByText('analysis.py', { exact: true })).toBeVisible()
  await expect(review.getByText('helper.py', { exact: true })).toBeVisible()
  expect(readFileSync(main, 'utf8')).toBe(script)
  const externalChange = helperSource + '# external draft\n'
  writeFileSync(helper, externalChange)
  await confirm.click()
  await expect(review.getByRole('alert')).toHaveText('相关脚本或草稿已变化，请重新预览改名')
  expect(readFileSync(main, 'utf8')).toBe(script)
  expect(readFileSync(helper, 'utf8')).toBe(externalChange)
  await review.getByRole('button', { name: '取消', exact: true }).click()
  await expect(editor).toContainText('output = double(6)')
  writeFileSync(helper, helperSource)
  await start.click()
  await expect(review).toBeVisible()
  await review.screenshot({ path: info.outputPath('workspace-rename.png') })
  await confirm.click()
  await expect(rename.getByRole('status')).toHaveText('改名已应用到 2 份草稿')
  await expect(editor).toContainText('output = scaled(6)')
  await expect(editor).toContainText('# double is documented here')
  expect(readFileSync(main, 'utf8')).toBe(script)
  expect(readFileSync(helper, 'utf8')).toBe(helperSource)
  await rename.getByRole('button', { name: '查看草稿 helper.py' }).click()
  await expect(editor).toContainText('def scaled(value):')
  expect(readFileSync(helper, 'utf8')).toBe(helperSource)
  await save.click()
  await expect.poll(() => readFileSync(helper, 'utf8')).toContain('def scaled(value):')
  expect(readFileSync(main, 'utf8')).toBe(script)
  expect(existsSync(marker)).toBe(false)
})
