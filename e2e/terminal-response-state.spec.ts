import type { Page } from '@playwright/test'
import { stripVTControlCharacters } from 'node:util'
import { readyPrompt } from '../src/terminal/commands.js'
import { expect, test } from './fixtures.js'

async function openTerminal(page: Page) {
  await page.getByRole('button', {name: '首页', exact: true}).click()
  await page.getByRole('button', {name: '终端模式', exact: true}).click()
  const pane = page.locator('.main .terminal-workspace')
  const screen = pane.locator('.xterm-screen')
  const input = pane.locator('.xterm-helper-textarea')
  await expect.poll(async () => readyPrompt('shell', stripVTControlCharacters(await screen.innerText()), false)).toBe(true)
  await pane.getByRole('button', {name: 'EcoAI 模式', exact: true}).click()
  await expect(screen).toContainText('> EcoAI')
  const ask = async (question: string) => {
    await input.focus()
    await page.keyboard.type(question)
    await page.keyboard.press('Enter')
  }
  return {pane, screen, input, ask}
}

test.describe('终端实时回复进度', () => {
  test.use({dawnOptions: {
    builtinFlash: true,
    firstChunkDelayMs: 2300,
    thinking: '核对样本和数据范围',
    thinkingHoldMs: 2500,
    reply: '请按样本条件核对范围。',
  }})

  test('同一状态行从等待切换到思考，结束后折叠详情保留正文和草稿', async ({dawn}) => {
    const {page} = dawn
    const {pane, screen, input, ask} = await openTerminal(page)
    await ask('请检查样本的适用范围')
    await expect(screen).toContainText('等待响应')
    const rows = screen.locator('.xterm-rows > div')
    const row = (await rows.allTextContents()).findIndex(line => line.includes('等待响应'))
    expect(row).toBeGreaterThan(-1)
    const status = rows.nth(row)
    const brain = pane.locator('.terminal-thinking-anchor .brain-circuit-icon')
    await expect(pane.locator('.terminal-model-anchor')).toHaveCount(1)
    await expect(brain).toHaveAttribute('data-active', 'true')
    await expect(status).toContainText('1 秒')
    await expect(status).toContainText('正在思考')
    await expect(screen).not.toContainText('核对样本和数据范围')
    const toggle = async () => {
      const bounds = await status.boundingBox()
      expect(bounds).not.toBeNull()
      await page.mouse.click(bounds!.x + 65, bounds!.y + bounds!.height / 2)
    }
    await toggle()
    await expect(screen).toContainText('核对样本和数据范围')
    await expect(status).toContainText('思考过程')
    await expect(screen).toContainText('请按样本条件核对范围。')
    await expect(brain).toHaveAttribute('data-active', 'false')
    const settled = await status.innerText()
    await input.focus()
    await page.keyboard.type('KEEP_DRAFT')
    await toggle()
    await expect(status).toHaveText(settled.replace('⌄', '›'))
    await expect(screen).not.toContainText('核对样本和数据范围')
    await expect(screen).toContainText('请按样本条件核对范围。')
    await expect(screen).toContainText('KEEP_DRAFT')
  })

  test('等待期间停止立即结束计时并恢复输入', async ({dawn}) => {
    const {page} = dawn
    const {pane, screen, input, ask} = await openTerminal(page)
    await ask('请检查样本范围')
    await expect(screen).toContainText('等待响应')
    await input.focus()
    await page.keyboard.press('Control+c')
    await expect(screen).toContainText('已停止')
    await expect(screen).not.toContainText('等待响应')
    await expect(screen).not.toContainText('已完成')
    await expect(pane.locator('.terminal-thinking-anchor .brain-circuit-icon')).toHaveAttribute('data-active', 'false')
    await page.keyboard.type('NEXT_DRAFT')
    await expect(screen).toContainText('> EcoAI NEXT_DRAFT')
  })
})

test.describe('终端模型错误', () => {
  test.use({dawnOptions: {builtinFlash: true, failStatus: 400}})
  test('模型请求失败时显示失败并结束活动指示', async ({dawn}) => {
    const {pane, screen, ask} = await openTerminal(dawn.page)
    await ask('请检查样本范围')
    await expect(screen).toContainText('回复失败')
    await expect(screen).not.toContainText('已完成')
    await expect(screen).not.toContainText('正在回复')
    await expect(pane.locator('.terminal-thinking-anchor .brain-circuit-icon')).toHaveAttribute('data-active', 'false')
  })
})
