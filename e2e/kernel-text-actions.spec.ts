import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test, expect, 在项目里开会话, 进坞 } from './fixtures.js'

const table = 'site,score\nforest,-2\nmeadow,3\n'
const code = 'import sys\nprint(' + JSON.stringify(table) + ', end="")\nprint("UNRELATED_DIAGNOSTIC", file=sys.stderr)'
test.use({ dawnOptions: { realKernels: true, reply: ['```python', code, '```'].join('\n') } })

test('copies and exports one real output, then asks with that exact source and the existing draft', async ({ dawn }) => {
  const { app, page } = dawn
  const executable = process.env.DAWN_TEST_PYTHON ?? '/usr/bin/python3'
  expect((await page.evaluate(path => window.dawn!.invoke('setInterpreter', { language: 'python', path }), executable)).ok).toBe(true)
  await 在项目里开会话(page)
  const chat = page.locator('main .conversation .composer textarea.composer-field')
  const send = page.getByRole('button', { name: '发送', exact: true })
  await chat.fill('准备内核输出验收')
  await send.click()
  await page.getByRole('button', { name: '在旁边编辑', exact: true }).click()
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  await pane.getByRole('button', { name: '运行脚本', exact: true }).click()
  const output = page.locator('main .conversation .kout-stdout').filter({ hasText: 'forest,-2' })
  await expect(output).toContainText('meadow,3', { timeout: 45_000 })
  const options = output.getByRole('button', { name: '输出操作', exact: true })
  const menu = page.getByRole('menu', { name: '输出操作', exact: true })
  await page.evaluate(() => {
    Object.defineProperty(navigator.clipboard, 'writeText', {
      configurable: true, value: async (text: string) => { (window as Window & { copiedKernelText?: string }).copiedKernelText = text },
    })
  })
  await options.click()
  await menu.getByRole('menuitem', { name: '复制输出文本' }).click()
  await expect(output.getByRole('status')).toHaveText('已复制输出文本')
  expect(await page.evaluate(() => (window as Window & { copiedKernelText?: string }).copiedKernelText)).toBe(table)

  const target = join(dawn.dir, 'one-output.csv')
  await app.evaluate(({ BrowserWindow }, file) => {
    BrowserWindow.getAllWindows()[0]!.webContents.session.once('will-download', (_event, item) => {
      ;(globalThis as typeof globalThis & { outputDownloadName?: string }).outputDownloadName = item.getFilename()
      item.setSavePath(file)
    })
  }, target)
  await options.click()
  await menu.getByRole('menuitem', { name: '导出当前输出' }).click()
  await expect.poll(() => existsSync(target) && readFileSync(target, 'utf8')).toBe(table)
  expect(await app.evaluate(() => (globalThis as typeof globalThis & { outputDownloadName?: string }).outputDownloadName)).toMatch(/^ecoai-output-.*\.csv$/)
  await expect(page.locator('.conversation .kout-stderr').getByRole('button', { name: '输出操作', exact: true })).toHaveCount(0)

  await chat.fill('重点解释这两行')
  await options.click()
  await menu.getByRole('menuitem', { name: '询问这条结果' }).click()
  await expect(chat).toBeFocused()
  await expect(chat).toHaveValue('重点解释这两行')
  const references = page.locator('main .conversation .composer').getByLabel('待发引用', { exact: true })
  await expect(references).toContainText('forest,-2')
  await expect(references).not.toContainText('UNRELATED_DIAGNOSTIC')
  await references.getByRole('button', { name: '移除引用 1', exact: true }).click()

  await pane.getByRole('button', { name: '收起代码编辑区', exact: true }).click()
  await 进坞(page, '笔记本')
  const notebookOutput = page.locator('.nb-cell .kout-stdout').filter({ hasText: 'forest,-2' })
  await notebookOutput.getByRole('button', { name: '输出操作', exact: true }).click()
  await menu.getByRole('menuitem', { name: '解释本次输出' }).click()
  await expect(chat).toHaveValue('重点解释这两行\n\n请解释本次输出及其局限，不要修改代码或运行工具。')
  await expect(references).toContainText('执行 1 的输出')
  const requests = dawn.chatRequests.length
  await chat.press('Enter')
  await expect.poll(() => dawn.chatRequests.length).toBe(requests + 1)
  const request = dawn.chatRequests.at(-1) as { body: { messages: { role: string; content: unknown }[] } }
  const lastUser = JSON.stringify(request.body.messages.findLast(message => message.role === 'user'))
  expect(lastUser).toContain('> forest,-2')
  expect(lastUser).toContain('> meadow,3')
  expect(lastUser).not.toContain('dawn-script-edit')
  await expect(references).toHaveCount(0)
})
