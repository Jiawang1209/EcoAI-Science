import { fileAction } from "./file-action.js"
import { readFileSync, existsSync } from "node:fs"
import { join } from "node:path"
import { applyLayout } from "../src/project/science-layout.js"
import { 进坞, expect, test, 在项目里开会话 } from './fixtures.js'

for (const language of ['R', 'python'] as const) {
  test.describe(language + ' native analysis', () => {
    const fail = language === 'R' ? 'attempts <- attempts + 1\nprint(missing_input)' : 'attempts += 1\nprint(missing_input)'
    const steps = [
      language === 'R' ? 'attempts <- 0\ncat("site,x\\na,NA\\nb,2")' : 'attempts = 0\nprint("site,x\\na,NA\\nb,2")',
      fail, fail,
      language === 'R' ? 'fixed <- 41' : 'fixed = 41',
      'print(fixed + attempts)',
    ]
    test.use({ dawnOptions: {
      realKernels: true, reply: '## 分析方法\n准备样本并复核。\n## 结果解读\n修复后得到计算结果。\n## 主要结论\n复核值为 42。\n## 局限性\n仅作运行验证。',
      toolCall: [
        { toolName: 'todo_write', args: { todos: [
          { content: '准备样本并检查缺失值', status: 'in_progress' },
          { content: '计算并复核结果', status: 'pending' },
        ] } },
        ...steps.map((code, index) => ({
          toolName: 'run_code', args: {
            language, code,
            analysisStep: index === 0 ? { number: 1, plan: ['准备样本', '计算', '复核'] } : { number: index === 4 ? 3 : 2 },
          },
        })),
      ],
    } })
    test('reports printed table quality and never replays a failed side effect', async ({ dawn }) => {
      const path = language === 'R' ? process.env.DAWN_TEST_R : process.env.DAWN_TEST_PYTHON
      test.skip(!path, '需要本机 Python/R 内核')
      const { page } = dawn
      expect((await page.evaluate(input => window.dawn!.invoke('setInterpreter', input), { language, path: path! })).ok).toBe(true)
      applyLayout(dawn.workspace)
      await 在项目里开会话(page)
      const input = page.locator('.conversation .composer textarea')
      await input.fill('用 ' + language + ' 在笔记本中运行多步数据分析并核对结果')
      await input.press('Enter')
      const requests = () => JSON.stringify(dawn.chatRequests)
      await expect.poll(requests).toContain('清单规划已结束')
      await expect.poll(requests, { timeout: 20000 }).toContain('缺失标记 1')
      await expect.poll(requests, { timeout: 15000 }).toContain('未重复执行')
      await expect.poll(requests, { timeout: 15000 }).toContain('计划步骤已执行完毕')
      const chat = page.locator('.conversation')
      await expect(chat.locator('.kout-text')).toHaveCount(0)
      const processView = chat.locator('.response-process').last()
      await processView.locator('.response-process-head').click()
      await processView.locator('.response-phase-head').last().click()
      const run = processView.locator('[data-tool-name="run_code"]').last()
      await run.locator('.tool-head').click()
      await expect(run.locator('.kout-text').last()).toContainText('42')
      await expect(run.getByRole('button', { name: '输出操作', exact: true }).last()).toBeVisible()
      const read = (path: string) => readFileSync(join(dawn.workspace, path), "utf8")
      const report = "results/reports/分析总报告.md"
      expect(existsSync(join(dawn.workspace, report))).toBe(false)
      await 进坞(dawn.page,"文件")
      await (await fileAction(dawn.page.locator(".right-dock"), "生成报告")).click()
      await expect.poll(()=>existsSync(join(dawn.workspace, report))).toBe(true)
      const overview = read(report)
      expect(overview).toContain("3 步已运行")
      expect(overview).toContain("42")
      expect(overview).not.toContain("待执行")
      expect(read("README.md")).toContain("查看分析总报告")
      const retry = read("results/reports/02_计算.md")
      expect(retry).toContain("第 1 次执行 · 失败")
      expect(retry).toContain("第 2 次执行 · 已运行")
      expect(retry).not.toContain("第 3 次执行")
      await expect(dawn.page.locator(".code-editor-panel")).toHaveCount(0)
    })
  })
}

test.describe('failed analysis with streamed output', () => {
  test.use({ dawnOptions: {
    realKernels: true,
    toolCall: { toolName: 'run_code', args: {
      language: 'python',
      code: 'for i in range(12): print(f"S{i+1:02}    {18+i:.1f}")\nraise AttributeError("Legend has no attribute set_fontsize")',
      description: '输出样地表格',
    } },
    reply: '已输出 12 行，设置图例字号时出错。',
  } })
  test('keeps failures visible and exports available from the grouped table', async ({ dawn }) => {
    const { page } = dawn
    const path = process.env.DAWN_TEST_PYTHON
    test.skip(!path, '需要本机 Python 内核')
    expect((await page.evaluate(path => window.dawn!.invoke('setInterpreter', { language: 'python', path }), path!)).ok).toBe(true)
    await 在项目里开会话(page)
    const chat = page.locator('.conversation')
    const input = chat.locator('.composer textarea')
    await input.fill('用 Python 输出样地表格')
    await input.press('Enter')
    await expect(chat.locator('.kout-ename')).toContainText('set_fontsize')
    await expect(chat.getByText(/已输出 12 行/)).toBeVisible()
    await expect(chat.locator('.kout-text')).toHaveCount(0)
    await expect(chat.getByRole('button', {name: 'AI 修复', exact: true})).toBeVisible()
    await chat.locator('.response-process-head').click()
    await chat.locator('.response-phase-head').click()
    const run = chat.locator('[data-tool-name="run_code"]')
    await run.locator('.tool-head').click()
    await expect(run.locator('.kout-text').last()).toContainText('S12')
    await run.getByRole('button', { name: '输出操作', exact: true }).last().click()
    await expect(page.getByRole('menuitem', {name: '导出当前输出'})).toBeVisible()
  })
})
