import { expect, test, 在项目里开会话 } from './fixtures.js'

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
      realKernels: true, reply: '计算已完成',
      toolCall: steps.map((code, index) => ({
        toolName: 'run_code', args: {
          language, code,
          analysisStep: index === 0 ? { number: 1, plan: ['准备样本', '计算', '复核'] } : { number: index === 4 ? 3 : 2 },
        },
      })),
    } })
    test('reports printed table quality and never replays a failed side effect', async ({ dawn }) => {
      const path = language === 'R' ? process.env.DAWN_TEST_R : process.env.DAWN_TEST_PYTHON
      test.skip(!path, '需要本机 Python/R 内核')
      const { page } = dawn
      expect((await page.evaluate(input => window.dawn!.invoke('setInterpreter', input), { language, path: path! })).ok).toBe(true)
      await 在项目里开会话(page)
      const input = page.locator('.conversation .composer textarea')
      await input.fill('用 ' + language + ' 在笔记本中运行多步数据分析并核对结果')
      await input.press('Enter')
      const requests = () => JSON.stringify(dawn.chatRequests)
      await expect.poll(requests, { timeout: 20000 }).toContain('缺失标记 1')
      await expect.poll(requests, { timeout: 15000 }).toContain('未重复执行')
      await expect.poll(requests, { timeout: 15000 }).toContain('计划步骤已执行完毕')
      await expect(page.locator('.conversation .kout-text').last()).toContainText('42', { timeout: 15000 })
    })
  })
}
