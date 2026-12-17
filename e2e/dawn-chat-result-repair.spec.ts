import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, 在项目里开会话, 进坞, type DawnFixture } from './fixtures.js'

test.use({ dawnOptions: { realKernels: true } })

async function start(dawn: DawnFixture, language: 'python' | 'R') {
  const { page } = dawn
  const path = language === 'python' ? process.env.DAWN_TEST_PYTHON : process.env.DAWN_TEST_R
  test.skip(!path, '需要本机 Python/R 内核')
  const reply = await page.evaluate(args => window.dawn!.invoke('setInterpreter', args), { language, path: path! })
  expect(reply.ok).toBe(true)
  await 在项目里开会话(page)
  const chat = page.locator('.conversation[data-quote-session-id]')
  const run = async (code: string) => {
    const sessionId = await chat.getAttribute('data-quote-session-id')
    expect(sessionId).toBeTruthy()
    const result = await page.evaluate(args => window.dawn!.invoke('runInKernel', args), { sessionId: sessionId!, language, code })
    expect(result.ok).toBe(true)
  }
  return { page, chat, run }
}

test('reviews, applies, runs and undoes a fix from chat without saving over the Python script', async ({ dawn }, info) => {
  const { page, chat } = await start(dawn, 'python')
  const prefix = 'raise RuntimeError("outside the selection")\r\n'
  const source = prefix + 'print(repair_value_missing + 1)\r\n'
  const path = join(dawn.workspace, 'chat-repair.py')
  writeFileSync(path, source)
  await 进坞(page, '文件')
  await page.getByRole('button', { name: /^chat-repair\.py\b/ }).click()
  await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
  await editor.evaluate(el => {
    const view = (el as HTMLElement & { cmTile: { root: { view: {
      state: { doc: { line(n: number): { from: number; to: number } } }
      dispatch(spec: unknown): void
    } } } }).cmTile.root.view
    const { from, to } = view.state.doc.line(2)
    view.dispatch({ selection: { anchor: from, head: to } })
  })
  await pane.getByRole('button', { name: '运行选区', exact: true }).click()
  await expect(pane.getByRole('button', { name: '转到报错行 L2', exact: true })).toBeVisible({ timeout: 20_000 })
  await chat.getByRole('button', { name: 'AI 修复', exact: true }).click()
  await expect(chat.locator('.chat-repair-preview pre')).toHaveText('print(21 * 2)')
  await expect(chat.locator('.chat-repair-preview pre')).toBeVisible()
  await expect(editor).toContainText('print(repair_value_missing + 1)')
  const modelRequest = (dawn.requests as { body?: { messages?: { role?: string; content?: unknown }[]; tools?: unknown[] } }[])
    .map(request => request.body)
    .find(body => body?.messages?.some(message => JSON.stringify(message.content)?.includes('Rewrite only the selected source')))
  expect(modelRequest).toBeDefined()
  expect(modelRequest?.tools ?? []).toHaveLength(0)
  const payload = modelRequest?.messages?.find(message => message.role === 'user')?.content
  const request = typeof payload === 'string' ? payload :
    (payload as { text?: string }[] | undefined)?.map(part => part.text ?? '').join('') ?? ''
  expect(JSON.parse(request)).toMatchObject({
    selected: 'print(repair_value_missing + 1)', prefix: '', suffix: '', related: [],
  })
  expect(request).not.toContain('outside the selection')
  await chat.screenshot({ path: info.outputPath('review-chat-repair.png'), animations: 'disabled' })
  await chat.getByRole('button', { name: '应用修复片段', exact: true }).click()
  await expect(editor).toContainText('print(21 * 2)')
  await expect(editor).toContainText('outside the selection')
  await expect(chat.locator('.kout-text')).toHaveCount(0)
  await chat.getByRole('button', { name: '运行修复后的代码', exact: true }).click()
  await expect(chat.locator('.kout-text')).toHaveText('42', { timeout: 20_000 })
  await chat.getByRole('button', { name: '撤回本次修复', exact: true }).click()
  await expect(editor).toContainText('print(repair_value_missing + 1)')
  expect(readFileSync(path, 'utf8')).toBe(source)
})

test('retries only once in the same real R kernel from a chat execution', async ({ dawn }) => {
  const { chat, run } = await start(dawn, 'R')
  await run('print(repair_value_missing + 1)')
  await chat.getByRole('button', { name: '修复并重跑一次', exact: true }).click()
  await expect(chat.locator('.kout-text')).toHaveText('[1] 42', { timeout: 25_000 })
  await expect(chat.locator('.turn-cellnote')).toHaveCount(2)
  await expect(chat.getByText('修复片段已重跑，结果显示在对话中', { exact: true })).toBeVisible()
})

test('keeps a suggested function call for manual review and does not rerun it automatically', async ({ dawn }) => {
  const { chat, run } = await start(dawn, 'python')
  await run('print(repair_reject)')
  await chat.getByRole('button', { name: '修复并重跑一次', exact: true }).click()
  await expect(chat.getByText('建议超出自动执行范围，请确认修复片段', { exact: true })).toBeVisible({ timeout: 25_000 })
  await expect(chat.getByRole('button', { name: '应用修复片段', exact: true })).toBeVisible()
  await expect(chat.locator('.turn-cellnote')).toHaveCount(1)
})

test('discards a pending repair if another cell changes the kernel', async ({ dawn }) => {
  const { chat, run } = await start(dawn, 'python')
  await run('print(repair_waiting)')
  await chat.getByRole('button', { name: 'AI 修复', exact: true }).click()
  await expect(chat.getByRole('button', { name: '终止修复建议', exact: true })).toBeVisible()
  await run('print(73)')
  await expect(chat.locator('.kout-text')).toHaveText('73')
  await expect(chat.getByText('内核已执行其他代码，修复已停止', { exact: true })).toBeVisible({ timeout: 25_000 })
  await expect(chat.getByRole('button', { name: '应用修复片段', exact: true })).toHaveCount(0)
  await expect(chat.locator('.turn-cellnote')).toHaveCount(2)
})

test('can cancel the model suggestion from the failure card', async ({ dawn }) => {
  const { chat, run } = await start(dawn, 'python')
  await run('print(repair_waiting)')
  await chat.getByRole('button', { name: 'AI 修复', exact: true }).click()
  await chat.getByRole('button', { name: '终止修复建议', exact: true }).click()
  await expect(chat.getByText('已终止修复建议', { exact: true })).toBeVisible()
  await expect(chat.getByRole('button', { name: 'AI 修复', exact: true })).toBeVisible()
  await expect(chat.getByRole('button', { name: '应用修复片段', exact: true })).toHaveCount(0)
  await expect(chat.locator('.turn-cellnote')).toHaveCount(1)
})

test.describe('agent tool result', () => {
  test.use({ dawnOptions: {
    realKernels: true,
    toolCall: {
      toolName: 'run_code',
      args: { language: 'python', code: 'print(repair_limit_a)' },
      say: '执行本次计算。',
    },
  } })

  test('does not automatically retry a failed repair a second time', async ({ dawn }) => {
    const { page, chat } = await start(dawn, 'python')
    await page.locator('main.main textarea.composer-field').fill('@Py 执行本次计算')
    await chat.getByRole('button', { name: '发送', exact: true }).click()
    const retry = chat.getByRole('button', { name: '修复并重跑一次', exact: true })
    await expect(retry).toBeVisible({ timeout: 25_000 })
    await retry.click()
    await expect(chat.locator('.turn-cellnote')).toHaveCount(1, { timeout: 25_000 })
    await expect(chat.locator('.turn-cellnote').first()).toContainText('print(repair_limit_b)')
    await expect(chat.locator('.turn-cellnote').first()).toContainText('报错')
    await expect(chat.getByText('修复片段已重跑，结果显示在对话中', { exact: true })).toBeVisible()
    await expect(chat.locator('.turn-cellnote')).toHaveCount(1)
  })
})
