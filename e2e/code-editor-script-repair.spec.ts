import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { SessionSnapshot } from '../src/protocol/index.js'
import { replaceEditorSource } from './code-editor-helpers.js'
import { expect, test, 在项目里开会话, 进坞, type DawnFixture } from './fixtures.js'

test.use({ dawnOptions: { realKernels: true, firstChunkDelayMs: 450 } })

async function openRepair(dawn: DawnFixture, language: 'R' | 'python', text: string) {
  const { page, workspace } = dawn
  const executable = language === 'R' ? process.env.DAWN_TEST_R : process.env.DAWN_TEST_PYTHON
  test.skip(!executable, '需要本机 Python/R 内核')
  expect((await page.evaluate(args => window.dawn!.invoke('setInterpreter', args), { language, path: executable! })).ok).toBe(true)
  const name = language === 'R' ? 'repair.R' : 'repair.py'
  const path = join(workspace, name)
  writeFileSync(path, text)
  await 在项目里开会话(page)
  await 进坞(page, '文件')
  await page.getByRole('button', { name: new RegExp('^' + name.replace('.', '\\.') + '\\b') }).click()
  await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
  const start = async () => {
    await pane.getByRole('button', { name: '脚本命令', exact: true }).click()
    const search = pane.getByRole('combobox', { name: '筛选编辑命令', exact: true })
    await search.fill('运行并自动修复')
    await search.press('Enter')
  }
  const source = () => editor.evaluate(el =>
    (el as HTMLElement & { cmTile: { root: { view: { state: { sliceDoc(): string } } } } }).cmTile.root.view.state.sliceDoc())
  const select = async (line: number) => {
    await editor.focus()
    await editor.evaluate((el, line) => {
      const view = (el as HTMLElement & { cmTile: { root: { view: {
        state: { doc: { line(n: number): { from: number; to: number } } }
        dispatch(spec: unknown): void
      } } } }).cmTile.root.view
      const { from, to } = view.state.doc.line(line)
      view.dispatch({ selection: { anchor: from, head: to } })
    }, line)
  }
  return { pane, editor, path, start, source, select }
}

function repairRequests(dawn: DawnFixture) {
  return (dawn.requests as { body?: { messages?: { role?: string; content?: unknown }[]; tools?: unknown[] } }[])
    .flatMap(({ body }) => {
      const messages = body?.messages ?? []
      if (!messages.some(message => JSON.stringify(message.content)?.includes('Rewrite only the selected source'))) return []
      const content = messages.find(message => message.role === 'user')?.content
      const payload = typeof content === 'string' ? content : Array.isArray(content) ? content.map(part => part.text ?? '').join('') : ''
      const context = JSON.parse(payload)
      return String(context.instruction).startsWith('Repair only this failed kernel fragment.')
        ? [{ context, tools: body?.tools }] : []
    })
}

for (const language of ['python', 'R'] as const) {
  test(language + ' repairs and reruns only the selected failed fragment in the shared kernel', async ({ dawn }, info) => {
    const outside = language === 'R' ? 'stop("outside the selection")' : 'raise RuntimeError("outside the selection")'
    const source = outside + '\r\nprint(repair_value_missing + 1)\r\n'
    const { pane, editor, path, start, source: draft, select } = await openRepair(dawn, language, source)
    await select(2)
    await start()
    await expect(pane.getByRole('status').filter({ hasText: '自动调试完成，已重试 1 次' })).toBeVisible({ timeout: 25_000 })
    await expect(pane.getByRole('region', { name: '运行结果', exact: true }).locator('.kout-text')).toContainText(/\b42\b/)
    expect(await draft()).toBe(outside + '\r\nprint(21 * 2)\r\n')
    const requests = repairRequests(dawn)
    expect(requests).toHaveLength(1)
    expect(requests[0]?.context).toMatchObject({ selected: 'print(repair_value_missing + 1)', prefix: '', suffix: '' })
    expect(requests[0]?.context.instruction).toContain('repair_value_missing')
    expect(requests[0]?.tools ?? []).toHaveLength(0)
    expect(readFileSync(path, 'utf8')).toBe(source)
    await pane.screenshot({ path: info.outputPath(language + '-script-repair.png'), animations: 'disabled' })
    await editor.press((process.platform === 'darwin' ? 'Meta' : 'Control') + '+z')
    expect(await draft()).toBe(source)

    // A late second reply for the failed cell must not even create a notebook entry.
    const sessionId = (await dawn.page.locator('.conversation').getAttribute('data-quote-session-id'))!
    const getCells = () => dawn.page.evaluate(async id => {
      const snapshot = await window.dawn!.invoke('subscribeSession', { sessionId: id })
      return (snapshot.data as SessionSnapshot).items.filter(item => item.type === 'cell')
    }, sessionId)
    const cells = await getCells()
    expect(cells).toHaveLength(2)
    const stale = await dawn.page.evaluate(args => window.dawn!.invoke('runInKernel', args), {
      sessionId, language, expectedCellId: cells[0]!.id, code: 'print(99)',
    })
    expect(stale).toMatchObject({ ok: false, error: { code: 'conflict' } })
    expect(await getCells()).toEqual(cells)
  })
}

test('stops after exactly three retries and keeps all run receipts in the editor', async ({ dawn }) => {
  const { pane, start } = await openRepair(dawn, 'python', 'print(repair_limit_a)\n')
  await start()
  await expect(pane.getByRole('alert').filter({ hasText: '自动调试已停止，请检查运行结果' })).toBeVisible({ timeout: 30_000 })
  expect(repairRequests(dawn)).toHaveLength(3)
  await pane.getByRole('button', { name: '执行记录', exact: true }).click()
  await expect(pane.locator('.script-execution-list > li')).toHaveCount(4)
})

test('rejects a model suggestion outside the automatic execution grammar', async ({ dawn }) => {
  const text = 'print(repair_reject)\n'
  const { pane, start, source } = await openRepair(dawn, 'python', text)
  await start()
  await expect(pane.getByRole('alert').filter({ hasText: '建议超出自动执行范围' })).toBeVisible({ timeout: 25_000 })
  expect(repairRequests(dawn)).toHaveLength(1)
  expect(await source()).toBe(text)
  await pane.getByRole('button', { name: '执行记录', exact: true }).click()
  await expect(pane.locator('.script-execution-list > li')).toHaveCount(1)
})

test('cancels an in-flight model repair without applying or running a new fragment', async ({ dawn }) => {
  const text = 'print(repair_waiting)\n'
  const { pane, start, source } = await openRepair(dawn, 'python', text)
  await start()
  await expect.poll(() => repairRequests(dawn).length).toBe(1)
  await pane.getByRole('button', { name: '结束自动调试', exact: true }).click()
  await expect(pane.getByRole('status').filter({ hasText: '已结束自动调试' })).toBeVisible()
  expect(await source()).toBe(text)
  await pane.getByRole('button', { name: '执行记录', exact: true }).click()
  await expect(pane.locator('.script-execution-list > li')).toHaveCount(1)
})

test.describe('draft changes during repair', () => {
  test.use({ dawnOptions: { realKernels: true, firstChunkDelayMs: 1_800 } })

  test('discards a repair reply when the user edits the source while it is pending', async ({ dawn }) => {
    const { pane, editor, start, source } = await openRepair(dawn, 'python', 'print(repair_original_missing)\n')
    await start()
    await expect.poll(() => repairRequests(dawn).length).toBe(1)
    await replaceEditorSource(editor, 'print(73)\n')
    await expect(pane.getByRole('alert').filter({ hasText: '脚本或选区已变化，自动调试已停止' })).toBeVisible()
    expect(await source()).toBe('print(73)\n')
    await pane.getByRole('button', { name: '执行记录', exact: true }).click()
    await expect(pane.locator('.script-execution-list > li')).toHaveCount(1)
  })
})
