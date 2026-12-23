import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { test, expect, 在项目里开会话, 进坞 } from './fixtures.js'
import type { ResponseOf, TaskSummary } from '../src/protocol/index.js'

test.use({ dawnOptions: { realKernels: true } })

for (const language of ['python', 'R'] as const) {
  test(language + ' prepares variable actions and guards confirmed removal', async ({ dawn }, info) => {
    const path = language === 'R' ? process.env.DAWN_TEST_R : process.env.DAWN_TEST_PYTHON
    test.skip(!path, '需要真实测试解释器')
    test.setTimeout(90_000)
    const { page, workspace } = dawn
    expect((await page.evaluate(args => window.dawn!.invoke('setInterpreter', args), { language, path: path! })).ok).toBe(true)
    await 在项目里开会话(page)
    const sessionId = await page.evaluate(async () => {
      const result = await window.dawn!.invoke('listTasks', {})
      return (result.data as TaskSummary[])[0]!.sessionId!
    })
    const run = async (code: string) => {
      expect((await page.evaluate(args => window.dawn!.invoke('runInKernel', args), { sessionId, language, code })).ok).toBe(true)
    }
    const name = 'plot "α"'
    await run(language === 'R'
      ? 'assign(\'plot "α"\', data.frame(site=c("Forest","Meadow"),biomass=c(12,17))); score <- 92; graph <- ggplot2::ggplot(data.frame(x=1:3,y=2:4),ggplot2::aes(x,y)) + ggplot2::geom_point()'
      : 'import pandas as pd\nfrom matplotlib.figure import Figure\nglobals()[\'plot "α"\'] = pd.DataFrame({"site":["Forest","Meadow"], "biomass":[12,17]})\nscore = 92\ngraph = Figure()\ngraph.subplots().plot([1,2,3],[2,3,4])')
    await 进坞(page, '概览')
    const panel = page.locator('.panel', { has: page.getByRole('heading', { name: '变量', exact: true }) })
    const row = (label: string) => panel.locator('li.var', { has: page.getByText(label, { exact: true }) })
    const item = (label: string) => page.getByRole('menuitem', { name: label, exact: true })
    await expect(row(name)).toBeVisible()
    await expect(panel.getByRole('button', { name: '变量操作：' + name, exact: true })).toBeVisible({ timeout: 6500 })

    const open = async (label: string) => {
      await panel.getByRole('button', { name: '变量操作：' + label, exact: true }).click()
      await expect(page.getByRole('menu', { name: '变量操作', exact: true })).toBeVisible()
    }
    await panel.getByRole('button', { name: '变量操作：' + name, exact: true }).press('Shift+F10')
    await item('查看变量结构').click()
    await expect(row(name).getByRole('region', { name: '查看变量结构' })).toContainText(/部分列名.*biomass/)
    await row(name).getByRole('button', { name: '收起变量结构' }).click()
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
        writeText: async (value: string) => { document.body.dataset.variableName = value },
      } })
    })
    await open(name)
    await item('拷贝变量名').click()
    await expect(page.locator('body')).toHaveAttribute('data-variable-name', name)
    await open('score')
    await item('估算对象内存').click()
    await expect(page.locator('.turns .kout-text').last()).toContainText(/bytes|[KMG]b/i)
    await open('graph')
    await item('显示此图形').click()
    await expect(page.locator('.turns img.kout-img').last()).toBeVisible()

    await open(name)
    await page.screenshot({ path: info.outputPath(language + '-variable-actions.png') })
    await item('询问此变量').click()
    const composer = page.locator('.conversation .composer textarea')
    await expect(composer).toHaveValue(/biomass/)
    await expect(composer).not.toHaveValue(/Meadow/)
    await composer.fill('')
    await open(name)
    await item('运行统计摘要').click()
    const summary = page.locator('.turns .kernel-text-fold').filter({
      has: page.getByRole('button', { name: (language === 'R' ? 'R' : 'Python') + ' 内核输出', exact: true }),
    }).last()
    const toggle = summary.getByRole('button', { expanded: false })
    await expect(toggle).toBeVisible()
    await expect(summary.locator('.kout-text')).toHaveCount(0)
    await toggle.click()
    await expect(summary.locator('.kernel-text-body')).toContainText('biomass')

    // Summary output may stream before the kernel is idle and its revision is available.
    const readGuard = () => page.evaluate(async args => {
      const result = await window.dawn!.invoke('listVariables', args)
      const captured = result.data as ResponseOf<'listVariables'>
      return captured.supported ? captured.variableContext : undefined
    }, { sessionId, language, includeVariableContext: true })
    let guard: Awaited<ReturnType<typeof readGuard>>
    await expect.poll(async () => {
      guard = await readGuard()
      return guard
    }).toBeTruthy()
    await run(language === 'R' ? 'score <- 97' : 'score = 97')
    const stale = await page.evaluate(args => window.dawn!.invoke('runInKernel', args),
      { sessionId, language, code: 'print("STALE_SENTINEL")', variableGuard: guard })
    expect(stale.ok).toBe(false)

    await expect(row('score')).toContainText('97')
    await open('score')
    await item('移出内核…').click()
    const removal = page.getByRole('dialog', { name: '移出内核变量', exact: true })
    await expect(removal.getByText('score', { exact: true })).toBeVisible()
    await removal.getByRole('button', { name: '取消', exact: true }).click()
    await expect(row('score')).toContainText('97')
    await open('score')
    await item('移出内核…').click()
    await run(language === 'R' ? 'score <- 101' : 'score = 101')
    await expect(row('score')).toContainText('101')
    await removal.getByRole('button', { name: '确认移出', exact: true }).click()
    await expect(panel.getByRole('alert')).toHaveText('内核变量已变化，请刷新后重试')
    await expect(row('score')).toContainText('101')
    await open('score')
    await item('移出内核…').click()
    await removal.getByRole('button', { name: '确认移出', exact: true }).click()
    await expect(row('score')).toHaveCount(0)
    await expect(row(name)).toBeVisible()
    await expect(page.locator('.turns')).not.toContainText('STALE_SENTINEL')

    await open(name)
    await item('生成导出脚本').click()
    const editor = page.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
    await expect(editor).toContainText(language === 'R' ? 'saveRDS' : 'to_csv')
    expect(existsSync(join(workspace, language === 'R' ? 'object.rds' : 'object.csv'))).toBe(false)
  })
}
