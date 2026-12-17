import { readFileSync, readdirSync } from 'node:fs'
import { join, sep } from 'node:path'
import { test, expect, 在项目里开会话, 进坞, CANNED_REPLY } from './fixtures.js'

test('only enabled workspace rules accompany ordinary main-chat messages', async ({ dawn }, info) => {
  const { page } = dawn
  const chat = page.locator('main.main .conversation')
  const draft = chat.locator('.composer textarea')
  await 在项目里开会话(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const open = async () => {
    await button('项目研究笔记').click()
    await button('项目研究规则').click({ timeout: 6000 })
    return page.getByRole('dialog')
  }
  const close = () => page.keyboard.press('Escape')
  const auto = () => page.getByRole('checkbox', { name: '本项目主对话的普通消息自动附带此规则', exact: true })
  const rule = '按样地分组，生物量使用 g/m²'
  const source = '虚构的取样方案'
  const bodyOf = (request: unknown) => (request as { body?: { messages?: Array<{ role: string; content: unknown }> } }).body
  const textOf = (content: unknown) => typeof content === 'string' ? content : Array.isArray(content)
    ? content.map((part: { text?: string }) => part.text ?? '').join('') : ''
  const sent = async (message: string, trigger: () => Promise<void>) => {
    const before = dawn.requests.length
    const replies = chat.getByText(CANNED_REPLY, { exact: false })
    const numberOfReplies = await replies.count()
    await trigger()
    const payload = () => dawn.requests.slice(before).map(bodyOf).find(body => body?.messages?.some(
      item => item.role === 'user' && textOf(item.content).startsWith(message),
    ))
    await expect.poll(payload).toBeDefined()
    await expect(chat.locator('.turn.user').last()).toContainText(message.split('\n', 1)[0]!)
    await expect(chat.locator('.turn.user').last()).not.toContainText(rule)
    await expect(replies).toHaveCount(numberOfReplies + 1)
    await expect(chat.getByRole('button', { name: '停止', exact: true })).toHaveCount(0)
    return JSON.stringify(payload())
  }
  const send = (message: string) => sent(message, async () => {
    await draft.fill(message)
    await chat.getByRole('button', { name: '发送', exact: true }).click()
  })

  await open()
  await button('新增研究规则').click()
  await page.getByRole('textbox', { name: '分组、单位或分析约定', exact: true }).fill(rule)
  await page.getByRole('textbox', { name: '规则来源（可选）', exact: true }).fill(source)
  await expect(auto()).not.toBeChecked()
  await button('保存此研究规则').click()
  await close()
  expect(await send('仅整理编号。')).not.toContain(rule)

  await open()
  await button('编辑此研究规则').click()
  await auto().check()
  await button('保存此研究规则').click()
  await page.getByRole('dialog').screenshot({ path: info.outputPath('project-research-rules.png') })
  await close()
  await 在项目里开会话(page)
  const payload = await send('整理研究项目的分组。')
  expect(payload).toContain(rule)
  expect(payload).toContain(source)
  const sessions = join(dawn.workspace, '.dawn', 'sessions')
  const storedUsers = () => readdirSync(sessions, { recursive: true, encoding: 'utf8' })
    .filter(file => file.endsWith('.jsonl') && file.includes(`${sep}pi${sep}sessions${sep}`))
    .flatMap(file => readFileSync(join(sessions, file), 'utf8').split('\n').filter(Boolean))
    .map(line => JSON.parse(line))
    .filter(entry => entry.type === 'message' && entry.message?.role === 'user')
  await expect.poll(() => JSON.stringify(storedUsers())).toContain('整理研究项目的分组。')
  expect(JSON.stringify(storedUsers())).not.toContain(rule)
  expect(JSON.stringify(storedUsers())).not.toContain(source)

  await 进坞(page, '对话')
  const dock = page.locator('aside.right-dock')
  await dock.getByRole('button', { name: '另开一段', exact: true }).click()
  const sideDraft = dock.getByPlaceholder(/输入问题/)
  const sideText = '只在侧边对话核对。'
  const beforeSide = dawn.requests.length
  await sideDraft.fill(sideText)
  await sideDraft.press('Enter')
  await expect(dock.getByText(CANNED_REPLY, { exact: false })).toBeVisible()
  const sidePayload = dawn.requests.slice(beforeSide).find(request => JSON.stringify(bodyOf(request) ?? {}).includes(sideText))
  expect(sidePayload).toBeDefined()
  expect(JSON.stringify(sidePayload)).not.toContain(rule)

  const explicitNote = '历史分析记录，供当前工作区核对。\n\n> 样点待复核。'
  expect(await send(explicitNote)).not.toContain(rule)
  await open()
  await button('编辑此研究规则').click()
  await auto().uncheck()
  await button('保存此研究规则').click()
  await close()
  expect(await send('只核对单位。')).not.toContain(rule)

  const edited = await sent('改发原问题。', async () => {
    await chat.locator('.turn.user').filter({ hasText: '整理研究项目的分组。' }).getByRole('button', { name: '修改' }).click()
    await chat.getByRole('textbox', { name: '修改这段话', exact: true }).fill('改发原问题。')
    await chat.locator('.turn.editing').getByRole('button', { name: '发送', exact: true }).click()
  })
  expect(edited).not.toContain(rule)
})
