import { test, expect, 开一段临时会话, 进坞 } from './fixtures.js'
import type { TaskSummary } from '../src/protocol/index.js'

test.use({ dawnOptions: { realKernels: true } })

test('previews wide Python and R tables without changing the source objects', async ({ dawn }) => {
  test.setTimeout(120_000)
  const python = process.env.DAWN_TEST_PYTHON
  const r = process.env.DAWN_TEST_R
  test.skip(!python || !r, '需要显式指定 Python 和 R 内核')
  const { page } = dawn
  await page.evaluate(async ([python, r]) => {
    for (const [language, path] of [['python', python], ['R', r]]) {
      const reply = await window.dawn!.invoke('setInterpreter', { language, path })
      if (!reply.ok) throw new Error(JSON.stringify(reply.error))
    }
  }, [python!, r!])
  await 开一段临时会话(page)
  const sessionId = await page.evaluate(async () => {
    const result = await window.dawn!.invoke('listTasks', {})
    return (result.data as TaskSummary[])[0]!.sessionId!
  })

  const opened = page.locator('.panel', { has: page.getByRole('heading', { name: '变量', exact: true }) })
  const run = async (language: 'python' | 'R', code: string) => {
    const reply = await page.evaluate(args => window.dawn!.invoke('runInKernel', args), { sessionId, language, code })
    expect(reply.ok).toBe(true)
  }
  for (const language of ['python', 'R'] as const) {
    const prefix = language === 'python' ? 'py' : 'r'
    const name = prefix + '样点'
    await run(language, language === 'python'
      ? `import pandas as pd\n${name} = pd.DataFrame({f"c{i}": [f"py-{i}-{j}" for j in range(205)] for i in range(23)})\n${name}.iloc[0, 0] = None`
      : `${name} <- setNames(as.data.frame(lapply(0:22, function(i) paste0("r-",i,"-",0:204))),paste0("c",0:22))\n${name}[1,1] <- NA_character_`)
    if (!(await opened.isVisible())) await 进坞(page, '概览')
    await opened.getByRole('button', { name: `预览数据：${name}`, exact: true }).click()
    const preview = opened.getByRole('region', { name: `预览数据：${name}`, exact: true })
    await expect(preview.getByText('NA', { exact: true })).toBeVisible()
    const filter = preview.getByRole('searchbox')
    await filter.fill(`${prefix}-0-152`)
    await expect(preview.locator('tbody tr')).toHaveCount(1)
    await expect(preview.getByText(`${prefix}-0-152`, { exact: true })).toBeVisible()
    await filter.clear()
    await preview.getByRole('button', { name: '样本下页', exact: true }).click()
    await preview.getByRole('button', { name: '下一组列', exact: true }).click()
    await expect(preview.getByText(`${prefix}-20-20`, { exact: true })).toBeVisible()
    for (let i = 0; i < 9; i++) await preview.getByRole('button', { name: '样本下页', exact: true }).click()
    await expect(preview.getByText(`${prefix}-22-204`, { exact: true })).toBeVisible()
    await preview.getByRole('button', { name: '返回变量列表', exact: true }).click()
    await run(language, language === 'python'
      ? `print("SOURCE_UNCHANGED", ${name}.shape == (205, 23) and pd.isna(${name}.iloc[0,0]) and ${name}.iloc[204,22] == "py-22-204")`
      : `cat("SOURCE_UNCHANGED", identical(dim(${name}), c(205L,23L)) && is.na(${name}[1,1]) && ${name}[205,23] == "r-22-204", "\\n")`)
    await expect(page.locator('.turns').getByText(/SOURCE_UNCHANGED (True|TRUE)/)).toHaveCount(language === 'python' ? 1 : 2)
  }

  const stale = await page.evaluate(sessionId => window.dawn!.invoke('sampleVariable', {
    sessionId, language: 'R', kernelInstanceId: 'previous-instance', name: 'r样点', rowOffset: 0, columnOffset: 0,
  }), sessionId)
  expect(stale.ok).toBe(false)

  await run('R', '数值表 <- matrix(c(0.9, -2, -10, 0.1, NA_real_), ncol=1)')
  await opened.getByRole('button', { name: '预览数据：数值表', exact: true }).click()
  const matrix = opened.getByRole('region', { name: '预览数据：数值表', exact: true })
  await matrix.getByRole('button', { name: '1', exact: true }).click()
  await expect(matrix.locator('tbody td')).toHaveText(['-10', '-2', '0.1', '0.9', 'NA'])
  await page.getByRole('button', { name: '新建任务' }).click()
  // Opening the setup dialog keeps the current session intact until the user confirms.
  const start = page.getByRole('button', { name: '开始对话', exact: true })
  await expect(start).toBeVisible()
  await expect(matrix).toHaveCount(1)
  await start.click()
  await expect(matrix).toHaveCount(0)
  await expect(opened.getByRole('button', { name: /预览数据：/ })).toHaveCount(0)
})
