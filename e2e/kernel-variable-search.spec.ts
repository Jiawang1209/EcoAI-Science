import { test, expect, 开一段临时会话, 进坞 } from './fixtures.js'
import type { TaskSummary } from '../src/protocol/index.js'

test.use({ dawnOptions: { realKernels: true } })

test('finds late-created objects and keeps the selected R or Python namespace', async ({ dawn }) => {
  test.setTimeout(120_000)
  const python = process.env.DAWN_TEST_PYTHON
  const r = process.env.DAWN_TEST_R
  test.skip(!python || !r, '需要显式指定 Python 和 R 内核')
  const { page } = dawn
  await page.evaluate(async interpreters => {
    for (const [language, path] of interpreters) {
      const reply = await window.dawn!.invoke('setInterpreter', { language, path })
      if (!reply.ok) throw new Error(JSON.stringify(reply.error))
    }
  }, [['python', python!], ['R', r!]])
  await 开一段临时会话(page)
  const sessionId = await page.evaluate(async () => {
    const result = await window.dawn!.invoke('listTasks', {})
    return (result.data as TaskSummary[])[0]!.sessionId!
  })

  const run = async (language: 'python' | 'R', code: string) => {
    const result = await page.evaluate(args => window.dawn!.invoke('runInKernel', args), { sessionId, language, code })
    expect(result.ok).toBe(true)
  }
  await run('python', 'import pandas as pd\nfor i in range(420): globals()[f"py_{i:03d}"] = i\n共享表 = pd.DataFrame({"marker": ["python-table"]})')
  await run('R', 'for (i in 1:420) assign(sprintf("r_%03d", i),i)\n共享表 <- data.frame(marker="r-table")')
  await 进坞(page, '概览')

  const panel = page.locator('.panel', { has: page.getByRole('heading', { name: '变量', exact: true }) })
  const search = panel.getByRole('searchbox', { name: '搜索变量' })
  const picker = panel.getByRole('group', { name: '变量内核' })
  await expect(search).toBeVisible({ timeout: 5000 })
  await expect(picker.getByRole('button', { name: 'R', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(panel.locator('.var')).toHaveCount(50)
  await expect(panel.getByText('r_420', { exact: true })).toHaveCount(0)
  await panel.getByRole('button', { name: '变量下页', exact: true }).click()
  await expect(panel.getByRole('button', { name: '变量上页', exact: true })).toBeEnabled()
  await search.fill('R_420')
  await expect(panel.getByText('r_420', { exact: true })).toBeVisible()
  await search.fill('missing-name')
  await expect(panel.getByText('没有匹配结果', { exact: true })).toBeVisible()

  await picker.getByRole('button', { name: 'Python', exact: true }).click()
  await search.fill('py_419')
  await expect(panel.getByText('py_419', { exact: true })).toBeVisible()
  await run('R', 'r_only <- 42')
  await expect(picker.getByRole('button', { name: 'Python', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await search.fill('共享表')
  await panel.getByRole('button', { name: '预览数据：共享表' }).click()
  await expect(panel.getByText('python-table', { exact: true })).toBeVisible()

  await picker.getByRole('button', { name: 'R', exact: true }).click()
  await search.fill('共享表')
  await panel.getByRole('button', { name: '预览数据：共享表' }).click()
  await expect(panel.getByText('r-table', { exact: true })).toBeVisible()
  await expect(panel.getByText('python-table', { exact: true })).toHaveCount(0)
})
