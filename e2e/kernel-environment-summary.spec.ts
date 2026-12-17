import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test, expect, 在项目里开会话, 进坞, type DawnFixture } from './fixtures.js'

const cases = [
  {
    name: 'python' as const,
    label: 'Python',
    extension: 'py',
    executable: process.env.DAWN_TEST_PYTHON ?? '/usr/bin/python3',
    setup: [
      'import pandas as pd', '# BODY_SHOULD_NOT_TRAVEL_WITH_METADATA',
      'samples = pd.DataFrame({f"column_{i}": [i] for i in range(28)})',
      'samples["biomass_latest"] = [42]',
      'secret = "PRIVATE_" + "VALUE_NOT_IN_SUMMARY"',
      'print(samples.shape)',
    ].join('\n'),
  },
  {
    name: 'R' as const,
    label: 'R',
    extension: 'R',
    executable: process.env.DAWN_TEST_R ?? '/usr/local/bin/R',
    setup: [
      '# BODY_SHOULD_NOT_TRAVEL_WITH_METADATA',
      'samples <- as.data.frame(setNames(rep(list(1:3), 28), paste0("column_", seq_len(28))))',
      'samples$biomass_latest <- c(41, 42, 43)',
      'secret <- paste0("PRIVATE_", "VALUE_NOT_IN_SUMMARY")',
      'makeActiveBinding("failing_active_object", function() stop("active binding must not run"), globalenv())',
      'print(dim(samples))',
    ].join('\n'),
  },
]

function lastRequest(dawn: DawnFixture) {
  const request = dawn.chatRequests.at(-1) as { body: { messages: { role: string; content: unknown }[] } }
  return JSON.stringify(request.body.messages.findLast(message => message.role === 'user')?.content)
}

for (const language of cases) {
  test.describe(language.label + ' environment inventory', () => {
    test.use({ dawnOptions: { realKernels: true } })
    test('stages and sends only scoped variable metadata from a real kernel', async ({ dawn }) => {
      test.setTimeout(120_000)
      let ready = false
      try {
        const args = language.name === 'R'
          ? ['--vanilla', '--slave', '-e', 'stopifnot(requireNamespace("IRkernel",quietly=TRUE))']
          : ['-c', 'import pandas, ipykernel']
        execFileSync(language.executable, args, { stdio: 'ignore', timeout: 20_000 })
        ready = true
      } catch { /* The scenario requires an installed kernel and its table library. */ }
      test.skip(!ready, 'Real ' + language.label + ' kernel unavailable')

      const { page } = dawn
      expect((await page.evaluate(({ language, path }) => window.dawn!.invoke('setInterpreter', { language, path }),
        { language: language.name, path: language.executable })).ok).toBe(true)
      writeFileSync(join(dawn.workspace, 'environment.' + language.extension), language.setup)
      await 在项目里开会话(page)
      const chat = page.locator('main .conversation .composer textarea.composer-field')
      const send = page.getByRole('button', { name: '发送', exact: true })
      await chat.fill('准备验证环境摘要')
      await send.click()
      await 进坞(page, '文件')
      await page.getByRole('button', { name: /^environment\./ }).click()
      await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
      const editor = page.getByRole('region', { name: '代码编辑区', exact: true })
      await editor.getByRole('button', { name: '运行脚本', exact: true }).click()
      await expect(editor.locator('.kout-stdout')).toContainText('29', { timeout: 45_000 })
      await expect(editor.getByText('正在当前会话内核中执行…', { exact: true })).toHaveCount(0, { timeout: 45_000 })

      // Consume normal notebook activity so only this attachment supplies the next question's metadata.
      await chat.fill('确认上一段执行结束')
      const prior = dawn.chatRequests.length
      await send.click()
      await expect.poll(() => dawn.chatRequests.length).toBe(prior + 1)
      await expect(send).toBeVisible()
      const attach = editor.getByRole('button', { name: '带入环境摘要', exact: true })
      const cards = page.locator('main .conversation .composer').getByLabel('待发引用', { exact: true })
      const question = '请用 samples 的 biomass_latest 列继续分析'
      await chat.fill(question)
      await attach.click()
      await expect(chat).toBeFocused()
      await expect(chat).toHaveValue(question)
      await expect(cards).toContainText(language.label + ' 内核环境摘要')
      await expect(cards).toContainText('biomass_latest')
      await expect(cards).toContainText('"matchingRun":{"execution":1,"status":"ok","plots":0,"scope":"script"')
      await expect(cards).not.toContainText('PRIVATE_VALUE_NOT_IN_SUMMARY')
      await expect(cards).not.toContainText('failing_active_object')
      expect(dawn.chatRequests).toHaveLength(prior + 1)

      await cards.getByRole('button', { name: '移除引用 1', exact: true }).click()
      await expect(chat).toHaveValue(question)
      await expect(cards).toHaveCount(0)
      await attach.click()
      await expect(cards).toContainText('biomass_latest')
      await cards.getByRole('button', { name: '查看引用来源 1', exact: true }).click()
      const overview = page.locator('.right-dock')
      await expect(overview.getByRole('heading', { name: '变量', exact: true })).toBeVisible()
      if (language.name === 'python') await expect(overview.getByRole('button', { name: '变量操作：samples', exact: true })).toBeVisible()
      await expect(chat).toHaveValue(question)
      await send.click()
      await expect.poll(() => dawn.chatRequests.length).toBe(prior + 2)
      const payload = lastRequest(dawn)
      expect(payload).toContain(question)
      expect(payload).toContain('biomass_latest')
      expect(payload).not.toContain('PRIVATE_VALUE_NOT_IN_SUMMARY')
      expect(payload).not.toContain('BODY_SHOULD_NOT_TRAVEL_WITH_METADATA')
      expect(payload).not.toContain('dawn-script-edit')
    })
  })
}
