import { test, expect, 开一段临时会话, 展开过程 } from './fixtures.js'

test.describe('Skill 检索与读取证据', () => {
  test.use({ dawnOptions: { toolCall: [
    { toolName: 'todo_write', args: { todos: [
      { content: '检索 EDA 工作流', status: 'in_progress' },
      { content: '读取技能说明', status: 'pending' },
    ] } },
    { toolName: 'search_skills', args: { query: 'EDA', limit: 3 } },
    { toolName: 'use_skill', args: { name: 'dataset-first-look', limit: 4000 } },
  ] } })
  test('检索后读取，折叠可见、展开指纹、重载恢复', async ({ dawn }) => {
    const { page } = dawn
    await 开一段临时会话(page)
    const owner = page.locator('main.main')
    const processIndex = await owner.locator('.response-process').count()
    const process = owner.locator('.response-process').nth(processIndex)
    const readTool = process.locator('.tool[data-tool-name="use_skill"]')
    await page.getByPlaceholder(/输入问题/).fill('技能检索验收：先检索 EDA 工作流，再读取说明')
    await page.getByRole('button', { name: '发送', exact: true }).click()
    await expect(page.getByText(/假模型已应答/).last()).toBeVisible()
    await expect(process).toHaveAttribute('data-complete', 'true')
    await expect(process.locator('.response-process-head')).toHaveAttribute('aria-expanded', 'false')
    await 展开过程(owner, processIndex)
    await expect(readTool.locator('.tool-head')).toHaveAttribute('aria-expanded', 'false')
    await expect(readTool.locator('.skill-read-summary')).toContainText('已读取技能 dataset-first-look')
    const bodies = JSON.stringify(dawn.requests)
    expect(bodies).toContain('"name":"search_skills"')
    expect(bodies).toContain('"name":"use_skill"')
    expect(bodies).toContain('contentSha256')
    expect(bodies).toContain('match')
    await page.screenshot({ path: 'test-results/skill-read-collapsed.png', animations: 'disabled' })
    await readTool.locator('.tool-head').click()
    await expect(readTool.locator('.tool-head')).toHaveAttribute('aria-expanded', 'true')
    await expect(readTool.locator('.skill-read-details')).toContainText('内容 SHA-256')
    await expect(readTool.locator('.skill-read-details')).toContainText('不代表代码已执行或科学结论已验证')
    await page.screenshot({ path: 'test-results/skill-read-expanded.png', animations: 'disabled' })
    await page.reload()
    await page.locator(".session-list .sess-item .row").first().click()
    await 展开过程(owner, processIndex)
    await expect(readTool.locator('.skill-read-summary')).toContainText('已读取技能 dataset-first-look')
  })
})

test('实际手动展开写入读取记录并恢复', async ({ dawn }) => {
  const { page } = dawn
  await 开一段临时会话(page)
  const owner = page.locator('main.main')
  const processIndex = await owner.locator('.response-process').count()
  const readTool = owner.locator('.response-process').nth(processIndex).locator('.tool[data-tool-name="skill_read"]')
  await page.getByPlaceholder(/输入问题/).fill('/skill:scientific-review 只审不运行')
  await page.getByRole('button', { name: '发送', exact: true }).click()
  await expect(page.getByText(/假模型已应答/).last()).toBeVisible()
  await 展开过程(owner, processIndex)
  await expect(readTool.locator('.skill-read-summary')).toContainText('已读取技能 scientific-review')
  await page.reload()
  await page.locator(".session-list .sess-item .row").first().click()
  await 展开过程(owner, processIndex)
  await expect(readTool.locator('.skill-read-summary')).toContainText('已读取技能 scientific-review')
})
