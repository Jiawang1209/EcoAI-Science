import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Locator } from '@playwright/test'
import { replaceEditorSource } from './code-editor-helpers.js'
import { test, expect, 在项目里开会话, 进坞, type DawnFixture } from './fixtures.js'

const languages = [
  {
    name: 'R' as const, extension: 'R', executable: process.env.DAWN_TEST_R ?? '/usr/local/bin/R',
    setup: 'plot_x <- 1:4\nplot_y <- c(1, 4, 2, 5)\n# Keep these data and comments',
    original: 'plot(plot_x, plot_y, col="blue")', replacement: 'plot(plot_x, plot_y, col="red")',
    unrelated: 'stop("this script must not be run")',
  },
  {
    name: 'python' as const, extension: 'py', executable: process.env.DAWN_TEST_PYTHON ?? '/usr/bin/python3',
    setup: 'get_ipython().run_line_magic("matplotlib", "inline")\nfrom matplotlib import pyplot as plt\nplot_x = [1, 2, 3, 4]\nplot_y = [1, 4, 2, 5]\n# Keep these data and comments',
    original: 'plt.plot(plot_x, plot_y, color="blue")\nplt.show()', replacement: 'plt.plot(plot_x, plot_y, color="red")\nplt.show()',
    unrelated: 'raise ValueError("this script must not be run")',
  },
]

async function selectPlot(editor: Locator, length: number) {
  await editor.evaluate((element, size) => {
    const { view } = (element as HTMLElement & {
      cmTile: { root: { view: { state: { doc: { length: number } }; dispatch: (spec: { selection: { anchor: number; head: number } }) => void } } }
    }).cmTile.root
    const end = view.state.doc.length
    view.dispatch({ selection: { anchor: end - size, head: end } })
  }, length)
}

function lastUser(dawn: DawnFixture) {
  const request = dawn.chatRequests.at(-1) as { body: { messages: { role: string; content: unknown }[] } }
  return request.body.messages.findLast(message => message.role === 'user')?.content
}

for (const language of languages) {
  let ready = false
  try {
    if (language.name === 'R') execFileSync(language.executable, ['--vanilla', '--slave', '-e', 'stopifnot(requireNamespace("IRkernel",quietly=TRUE))'], { stdio: 'ignore', timeout: 20_000 })
    // Importing matplotlib_inline can enumerate system fonts during test discovery.
    // Missing modules may skip this case. Broken imports must fail in the real run.
    else execFileSync(language.executable, ['-B', '-c',
      'from importlib.util import find_spec; raise SystemExit(not all(map(find_spec, ("ipykernel", "matplotlib", "matplotlib_inline"))))',
    ], { stdio: 'ignore', timeout: 20_000 })
    ready = true
  } catch { /* This scenario explicitly needs a real local plotting kernel. */ }
  test.describe(`${language.name} source-bound figure changes`, () => {
    test.use({ dawnOptions: {
      realKernels: true, plotPython: ready && language.name === 'python' ? language.executable : undefined,
      replyForPrompt: text => text.includes('<!-- dawn-script-edit:')
        ? ['```' + language.name, language.replacement, '```'].join('\n') : undefined,
    } })

    test('reviews the exact prior plot then reruns only its selection in the real kernel', async ({ dawn }, info) => {
      test.skip(!ready, `No real ${language.name} plotting kernel`)
      test.setTimeout(120_000)
      const { page } = dawn
      expect((await page.evaluate(({ language, path }) => window.dawn!.invoke('setInterpreter', { language, path }),
        { language: language.name, path: language.executable })).ok).toBe(true)
      const original = language.setup + '\n' + language.original
      const path = join(dawn.workspace, `redraw-origin.${language.extension}`)
      const other = join(dawn.workspace, `unrelated.${language.extension}`)
      writeFileSync(path, original)
      writeFileSync(other, language.unrelated)
      await 在项目里开会话(page)
      const chat = page.locator('.conversation .composer textarea.composer-field')
      const send = page.getByRole('button', { name: '发送', exact: true })
      await chat.fill('准备图形重绘')
      await send.click()
      await 进坞(page, '文件')
      await page.getByRole('button', { name: /^redraw-origin\./ }).click()
      await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
      const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
      const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
      await expect(editor).toBeVisible()
      await pane.getByRole('button', { name: '运行脚本', exact: true }).click()
      const gallery = pane.getByRole('region', { name: '会话图形历史', exact: true })
      await expect(gallery.locator('img.kout-img')).toBeVisible({ timeout: 45_000 })
      await expect(pane.getByText('正在当前会话内核中执行…', { exact: true })).toHaveCount(0, { timeout: 45_000 })
      await selectPlot(editor, language.original.length)
      await pane.getByRole('button', { name: '运行选区', exact: true }).click()
      await expect(gallery).toContainText('2 / 2', { timeout: 45_000 })
      await expect(pane.getByText('正在当前会话内核中执行…', { exact: true })).toHaveCount(0, { timeout: 45_000 })
      const src = (await gallery.locator('img.kout-img').getAttribute('src'))!
      await expect(chat).toHaveValue('')

      const review = page.getByRole('button', { name: '查看差异', exact: true })
      const questions = language.name === 'python'
        ? ['解释刚才那张图', '把刚才那张图改成蓝色可以吗']
        : ['把刚才那张图改成蓝色，先不重绘']
      for (const question of questions) {
        if (language.name === 'R') await gallery.getByRole('button', { name: '添加到对话', exact: true }).click()
        await chat.fill(question)
        const before = dawn.chatRequests.length
        await send.click()
        await expect.poll(() => dawn.chatRequests.length).toBe(before + 1)
        expect(JSON.stringify(lastUser(dawn))).toContain(question)
        if (language.name === 'R') {
          expect(JSON.stringify(lastUser(dawn))).toContain('执行 2 · 图形 1')
        }
        expect(lastUser(dawn)).toEqual(expect.arrayContaining([
          expect.objectContaining({ type: 'image_url', image_url: expect.objectContaining({ url: src.replace(/[\r\n]/g, '') }) }),
        ]))
        expect(JSON.stringify(lastUser(dawn))).not.toContain('dawn-script-edit')
        await expect(send).toBeVisible()
        await expect(review).toHaveCount(0)
        await expect(gallery).toContainText('2 / 2')
        await expect(gallery.locator('img.kout-img')).toHaveAttribute('src', src)
      }
      if (language.name === 'R') {
        await gallery.getByRole('button', { name: '添加到对话', exact: true }).click()
        await pane.getByRole('button', { name: '收起代码编辑区', exact: true }).click()
        await 进坞(page, '文件')
        await page.getByRole('button', { name: /^unrelated\./ }).click()
        await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
        await expect(pane.locator('.code-editor-name')).toContainText('unrelated.R')
      }

      await chat.fill(language.name === 'python' ? '请把刚才那张图的线条变成红色' : '把这一张图的颜色换成红色')
      await send.click()
      await expect(review).toBeVisible()
      const requestText = JSON.stringify(lastUser(dawn))
      expect(requestText).toContain('dawn-script-edit')
      expect(requestText).toContain('Keep these data and comments')
      expect(requestText).not.toContain('this script must not be run')
      await review.click()
      const dialog = page.getByRole('dialog', { name: '审阅脚本修改', exact: true })
      await expect(dialog).toContainText(`redraw-origin.${language.extension}`)
      await expect(dialog.locator('[data-kind="add"]')).toContainText('red')
      await expect(gallery).toContainText('2 / 2')
      const redraw = dialog.getByRole('button', { name: '应用并重绘', exact: true })
      await expect(redraw).toBeEnabled()
      await redraw.click()
      await expect(gallery).toContainText('3 / 3', { timeout: 45_000 })
      await expect(gallery.locator('img.kout-img')).not.toHaveAttribute('src', src)
      await expect(pane.getByText('已通过原内核重绘，可在图形历史中查看', { exact: true })).toBeVisible()
      expect(readFileSync(path, 'utf8')).toBe(original)
      expect(readFileSync(other, 'utf8')).toBe(language.unrelated)

      await pane.getByRole('button', { name: '收起代码编辑区', exact: true }).click()
      await 进坞(page, '笔记本')
      await expect(page.locator('.nb-cell .nb-code').last()).toHaveText(language.replacement)
      await page.screenshot({ path: info.outputPath('redrawn-original-plot.png') })

      if (language.name === 'R') {
        await 进坞(page, '文件')
        await page.getByRole('button', { name: /^redraw-origin\./ }).click()
        await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
        await editor.press((process.platform === 'darwin' ? 'Meta' : 'Control') + '+z')
        await selectPlot(editor, language.original.length)
        await pane.getByRole('button', { name: '运行选区', exact: true }).click()
        await expect(gallery).toContainText('4 / 4', { timeout: 45_000 })
        await gallery.getByRole('button', { name: '添加到对话', exact: true }).click()
        await chat.fill('请重绘这张图，把颜色改成红色')
        await send.click()
        await expect(review).toBeVisible()
        await review.click()
        await expect(redraw).toBeEnabled()
        const sessionId = (await page.locator('.conversation').getAttribute('data-quote-session-id'))!
        const response = await page.evaluate(id => window.dawn!.invoke('runInKernel', {
          sessionId: id, language: 'R', code: 'plot_x <- plot_x + 1L',
        }), sessionId)
        expect(response.ok).toBe(true)
        await redraw.click()
        await expect(pane.getByRole('alert')).toContainText('原内核或绘图来源已变化')
        await expect(gallery).toContainText('4 / 4')
        expect(readFileSync(path, 'utf8')).toBe(original)
      }
    })
  })
}
