import { expect, test, 在项目里开会话 } from './fixtures.js'
import { replaceEditorSource } from './code-editor-helpers.js'
import type { SessionSnapshot, TaskSummary } from '../src/protocol/index.js'

for (const language of ['python', 'R'] as const) {
  test.describe(language + ' live script comparison', () => {
    test.use({ dawnOptions: { reply: '```' + language + '\nprint(0)\n```', realKernels: true, plotPython: language === 'python' ? process.env.DAWN_TEST_PYTHON : undefined } })
    test('compares code, output and both figures without running the script again', async ({ dawn }, info) => {
      const executable = language === 'python' ? process.env.DAWN_TEST_PYTHON : process.env.DAWN_TEST_R
      test.skip(!executable, '需要显式指定真实解释器')
      test.setTimeout(100_000)
      const { page } = dawn
      const configured = await page.evaluate(args => window.dawn!.invoke('setInterpreter', args), { language, path: executable! })
      expect(configured.ok).toBe(true)
      await 在项目里开会话(page)
      await page.getByPlaceholder(/输入问题/).fill('对比两次脚本试验')
      await page.getByRole('button', { name: '发送', exact: true }).click()
      await page.getByRole('button', { name: '在旁边编辑', exact: true }).click()
      const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
      const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
      const sessionId = await page.evaluate(async () => {
        const result = await window.dawn!.invoke('listTasks', {})
        return (result.data as TaskSummary[])[0]!.sessionId!
      })
      const cellCount = () => page.evaluate(async id => {
        const result = await window.dawn!.invoke('subscribeSession', { sessionId: id })
        return (result.data as SessionSnapshot).items.filter(item => item.type === 'cell').length
      }, sessionId)

      for (const n of [11, 22]) {
        await replaceEditorSource(editor, language === 'R' ? `print(${n})\nplot(1:3, main="${n}")` :
          `import matplotlib.pyplot as plt\nprint(${n})\nplt.plot([0,${n}])\nplt.show()`)
        await pane.getByRole('button', { name: '运行脚本', exact: true }).click()
        await expect(pane.locator('.kout-text')).toContainText(String(n))
        await expect(pane.locator('.kernel-plot-gallery img.kout-img')).toBeVisible()
      }
      await expect.poll(cellCount).toBe(2)
      await expect(pane.getByRole('button', { name: '执行记录', exact: true })).toBeVisible({ timeout: 6000 })
      await pane.getByRole('button', { name: '执行记录', exact: true }).click()
      await pane.getByRole('button', { name: '对比上次结果', exact: true }).first().click()
      const dialog = page.getByRole('dialog', { name: '运行结果对比', exact: true })
      const columns = dialog.locator('.script-run-comparison > section')
      await expect(columns).toHaveCount(2)
      await expect(columns.first().locator('.kout-text')).toContainText('11')
      await expect(columns.last().locator('.kout-text')).toContainText('22')
      await expect(dialog.locator('.code-editor-diff-lines')).toContainText('print(22)')
      const images = dialog.locator('img.kout-img')
      await expect(images).toHaveCount(2)
      await expect.poll(() => images.evaluateAll(nodes => nodes.every(el => (el as HTMLImageElement).naturalWidth > 0))).toBe(true)
      await expect.poll(() => columns.evaluateAll(nodes => nodes[0]!.getBoundingClientRect().right <= nodes[1]!.getBoundingClientRect().left)).toBe(true)
      await page.screenshot({ path: info.outputPath(language + '-comparison.png') })
      await page.setViewportSize({ width: 680, height: 840 })
      await expect.poll(() => columns.evaluateAll(nodes => nodes[0]!.getBoundingClientRect().bottom <= nodes[1]!.getBoundingClientRect().top)).toBe(true)
      await expect.poll(() => dialog.locator('.code-editor-diff-lines').evaluate(element => element.getBoundingClientRect().height)).toBeGreaterThan(60)
      await page.keyboard.press('Escape')
      await expect(dialog).toHaveCount(0)
      await page.setViewportSize({ width: 1440, height: 900 })
      const history = pane.getByRole('region', { name: '会话图形历史', exact: true })
      const figures = history.locator('img.kout-img')
      const latest = await figures.getAttribute('src')
      await history.getByRole('button', { name: '固定此图以对照' }).click()
      await history.getByRole('button', { name: '上一张图' }).click()
      await expect(figures).toHaveCount(2)
      await expect.poll(() => figures.evaluateAll(nodes => nodes.every(node => (node as HTMLImageElement).naturalWidth > 0))).toBe(true)
      expect(await figures.first().getAttribute('src')).not.toBe(latest)
      expect(await figures.last().getAttribute('src')).toBe(latest)
      await history.scrollIntoViewIfNeeded()
      const sideBySide = () => figures.evaluateAll(nodes => {
        const [left, right] = nodes.map(node => node.getBoundingClientRect())
        return !!left && !!right && left.right <= right.left && Math.abs(left.top - right.top) < 3
      })
      await expect.poll(sideBySide).toBe(true)
      await expect(figures.first()).toBeInViewport({ ratio: 0.98 })
      await expect(figures.last()).toBeInViewport({ ratio: 0.98 })
      await expect(history).toContainText('对照图 · 执行 2')
      await page.screenshot({ path: info.outputPath(language + '-pinned.png') })
      await history.getByRole('button', { name: '结束图形对照' }).click()
      await expect(figures).toHaveCount(1)
      await history.getByRole('button', { name: '定位绘图片段' }).click()
      await expect(editor).toContainText('print(11)')
      await expect(editor).not.toContainText('print(22)')
      expect(await cellCount()).toBe(2)
    })
  })
}
