import { test, expect, 开一段临时会话, 进坞 } from './fixtures.js'
import type { TaskSummary } from '../src/protocol/index.js'

test.use({ dawnOptions: { realKernels: true } })

for (const language of ['python', 'R'] as const) {
  test(language + ' inspects model fields and paged containers without modifying them', async ({ dawn }, info) => {
    const path = language === 'R' ? process.env.DAWN_TEST_R : process.env.DAWN_TEST_PYTHON
    test.skip(!path, '需要真实测试解释器')
    test.setTimeout(90_000)
    const { page } = dawn
    expect((await page.evaluate(args => window.dawn!.invoke('setInterpreter', args), { language, path: path! })).ok).toBe(true)
    await 开一段临时会话(page)
    const sessionId = await page.evaluate(async () => {
      const reply = await window.dawn!.invoke('listTasks', {})
      return (reply.data as TaskSummary[])[0]!.sessionId!
    })
    const run = async (code: string) => {
      expect((await page.evaluate(args => window.dawn!.invoke('runInKernel', args), { sessionId, language, code })).ok).toBe(true)
    }
    await run(language === 'R' ? [
      'x <- 0:7', 'fit <- lm(I(3*x+2) ~ x)',
      'parameters <- list(method="OLS",nested=1:2,empty=NA_character_)', 'series <- as.list(0:204)',
    ].join('\n') : [
      'import numpy as np', 'from sklearn.linear_model import LinearRegression',
      'x = np.arange(8).reshape(-1, 1)', 'fit = LinearRegression().fit(x, (3*x+2).ravel())',
      'parameters = {"method":"OLS","nested":[1,2],"empty":None}', 'series = tuple(range(205))',
    ].join('\n'))
    await 进坞(page, '概览')
    const variables = page.locator('.panel', { has: page.getByRole('heading', { name: '变量', exact: true }) })
    await expect(variables.getByText('fit', { exact: true })).toBeVisible()
    await expect(variables.getByRole('button', { name: '预览数据：fit', exact: true })).toBeVisible({ timeout: 6000 })
    await variables.getByRole('button', { name: '预览数据：fit', exact: true }).click()
    const model = variables.getByRole('region', { name: '预览数据：fit', exact: true })
    if (language === 'R') {
      await expect(model.getByRole('columnheader', { name: /Estimate/ })).toBeVisible()
      await expect(model.locator('tr', { hasText: '(Intercept)' })).toContainText('2')
      await expect(model.locator('tbody tr').last()).toContainText('3')
    } else {
      const slope = model.locator('tbody tr', { hasText: 'coef_' })
      await expect(slope).toBeVisible()
      expect(Number(JSON.parse((await slope.locator('td').last().textContent())!)[0])).toBeCloseTo(3)
    }
    await model.locator('table').screenshot({ path: info.outputPath(language + '-model.png') })
    await model.getByRole('button', { name: '返回变量列表', exact: true }).click()

    await variables.getByRole('button', { name: '预览数据：parameters', exact: true }).click()
    const container = variables.getByRole('region', { name: '预览数据：parameters', exact: true })
    await expect(container.locator('tbody tr')).toHaveCount(3)
    await expect(container.locator('tr', { hasText: 'method' })).toContainText('OLS')
    await expect(container.locator('tr', { hasText: 'empty' }).locator('td').last()).toHaveText('NA')
    await container.getByRole('button', { name: '返回变量列表', exact: true }).click()

    const pageResult = await page.evaluate(args => window.dawn!.invoke('sampleVariable', args), {
      sessionId, language, name: 'series', rowOffset: 200, columnOffset: 2,
    })
    expect(pageResult.ok).toBe(true)
    expect(pageResult.data).toMatchObject({ total: 205, width: 3, columns: ['Value'], rows: [['200'], ['201'], ['202'], ['203'], ['204']] })
    const legacy = await page.evaluate(args => window.dawn!.invoke('listVariables', args), { sessionId, language })
    expect(legacy.ok).toBe(true)
    expect(JSON.stringify(legacy.data)).not.toContain('"previewKind"')
    await run(language === 'R'
      ? 'cat("FIELDS_UNCHANGED", nobs(fit)==8 && abs(coef(fit)[[2]]-3)<1e-10 && parameters$method=="OLS" && length(series)==205, "\\n")'
      : 'print("FIELDS_UNCHANGED", fit.n_features_in_ == 1 and abs(fit.coef_[0]-3)<1e-10 and parameters["method"]=="OLS" and len(series) == 205)')
    await expect(page.locator('.turns')).toContainText(/FIELDS_UNCHANGED (True|TRUE)/)
  })
}
