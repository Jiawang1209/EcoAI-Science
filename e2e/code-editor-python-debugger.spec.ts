import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, 在项目里开会话 } from './fixtures.js'
import { replaceEditorSource } from './code-editor-helpers.js'

const fence = String.fromCharCode(96).repeat(3)
test.use({ dawnOptions: { reply: fence + 'python\nprint(0)\n' + fence, realKernels: true } })

test('pauses a saved Python script, shows its locals, steps and captures stdout', async ({ dawn }, info) => {
  const executable = process.env.DAWN_TEST_PYTHON
  test.skip(!executable, '需要实际配置的 Python 解释器及 debugpy')
  const { page, workspace } = dawn
  expect((await page.evaluate(path => window.dawn!.invoke('setInterpreter', { language: 'python', path }), executable!)).ok).toBe(true)
  await 在项目里开会话(page)
  await page.getByPlaceholder(/输入问题/).fill('打开需要断点调试的脚本')
  await page.getByRole('button', { name: '发送', exact: true }).click()
  await page.getByRole('button', { name: '在旁边编辑', exact: true }).click()
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
  const marker = join(workspace, 'debug-completed.txt')
  const script = 'value = 319\nvalue += 1\nprint(value)\nfrom pathlib import Path\nPath("debug-completed.txt").touch()'
  await replaceEditorSource(editor, script)
  await pane.getByRole('button', { name: '断点调试', exact: true }).click({ timeout: 6000 })
  const panel = pane.getByRole('region', { name: 'Python 断点调试' })
  const start = panel.getByRole('button', { name: '启动调试', exact: true })
  await expect(start).toBeDisabled()
  await pane.getByRole('textbox', { name: '脚本保存路径' }).fill('pause.py')
  await pane.getByRole('button', { name: '保存脚本' }).click()
  await expect(start).toBeEnabled()
  const breakpointAtLineTwo = async () => {
    await editor.evaluate((element, offset) => {
      const node = element as HTMLElement & { cmTile: { root: { view: { dispatch: (change: unknown) => void } } } }
      node.cmTile.root.view.dispatch({ selection: { anchor: offset } })
    }, script.indexOf('value +='))
    await panel.getByRole('button', { name: '切换当前行断点' }).click()
  }
  await breakpointAtLineTwo()
  await expect(panel.getByRole('status', { name: '已设断点' })).toHaveText('L2')
  await start.click()
  const locals = panel.getByRole('region', { name: '局部变量' })
  const stack = panel.getByRole('region', { name: '调用栈' })
  await expect(locals.getByText('value = 319', { exact: true })).toBeVisible({ timeout: 15_000 })
  await expect(stack).toContainText('pause.py L2')
  expect(existsSync(marker)).toBe(false)
  await pane.screenshot({ path: info.outputPath('debug-paused.png') })
  await panel.getByRole('button', { name: '单步跳过' }).click()
  await expect(locals).toContainText('value = 320', { timeout: 10000 })
  await expect(stack).toContainText('pause.py L3')
  await expect(pane.getByRole('button', { name: '跳转到行', exact: true })).toHaveText('L3')
  await panel.getByRole('button', { name: '终止调试' }).click()
  await expect(panel.getByText('调试已结束')).toBeVisible()
  expect(existsSync(marker)).toBe(false)
  await start.click()
  await expect(locals).toContainText('value = 319', { timeout: 15000 })
  await replaceEditorSource(editor, script + '\n# editing stops the active process')
  await expect(start).toBeDisabled()
  await expect(panel.getByRole('button', { name: '终止调试' })).toHaveCount(0)
  expect(existsSync(marker)).toBe(false)
  await replaceEditorSource(editor, script)
  await expect(start).toBeEnabled()
  await breakpointAtLineTwo()
  await start.click()
  await expect(locals).toContainText('value = 319', { timeout: 15000 })
  await panel.getByRole('button', { name: '继续运行' }).click()
  await expect(panel.getByLabel('调试输出')).toContainText('320', { timeout: 15000 })
  await expect(panel.getByText('调试已结束')).toBeVisible()
  expect(existsSync(marker)).toBe(true)
})
