import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, 开一段临时会话 } from './fixtures.js'

test.use({dawnOptions: {builtinFlash: true, firstChunkDelayMs: 180}})

test('记录各次模型请求的时间点以及工具数量，不写入对话内容', async ({dawn}) => {
  const {page, dir, chatRequests} = dawn
  await 开一段临时会话(page)
  const field = page.locator('textarea.composer-field')
  const send = async (text: string, index: number) => {
    await expect(page.getByRole('button', {name: '发送', exact: true})).toBeEnabled()
    await field.fill(text)
    await field.press('Enter')
    await expect(page.locator('.turn.agent .bubble').nth(index)).toContainText('假模型已应答')
  }
  await send('你好', 0)
  await send('请读取样本并完成回归分析', 1)
  const read = () => {
    const files = readdirSync(dir, {recursive: true, encoding: 'utf8'}).filter(file => file.endsWith('response-timings.jsonl'))
    if (files.length === 0) return []
    expect(files).toHaveLength(1)
    const content = readFileSync(join(dir, files[0]!), 'utf8')
    expect(content).not.toMatch(/你好|读取样本|假模型已应答/)
    return content.trim().split('\n').filter(Boolean).map(line => JSON.parse(line))
  }
  await expect.poll(() => read().length).toBe(2)
  const rows = read()
  expect(chatRequests).toHaveLength(2)
  expect(rows.map(row => row.quick)).toEqual([true, false])
  expect(rows.map(row => row.tools)).toEqual(chatRequests.map(
    request => (request as {body: {tools?: unknown[]}}).body.tools?.length ?? 0,
  ))
  expect(rows[1].tools).toBeGreaterThan(0)
  for (const row of rows) {
    expect(row.headersMs).toBeGreaterThanOrEqual(row.prepareMs)
    expect(row.firstTextMs).toBeGreaterThanOrEqual(row.headersMs)
    expect(row.totalMs).toBeGreaterThanOrEqual(row.firstTextMs)
    expect(row).not.toHaveProperty('firstThinkingMs')
  }
})
