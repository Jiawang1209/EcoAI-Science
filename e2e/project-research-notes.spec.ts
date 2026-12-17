import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type { Page } from '@playwright/test'
import { expect, test, 在项目里开会话 } from './fixtures.js'
import type { TaskSummary } from '../src/protocol/index.js'

test.use({ dawnOptions: { realKernels: true } })

async function openNotes(page: Page) {
  await page.getByRole('button', { name: '项目研究笔记', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: '项目研究笔记', exact: true })
  await expect(dialog).toBeVisible()
  return { dialog, note: dialog.getByRole('textbox', { name: '分析进度笔记', exact: true }) }
}

test('keeps research notes in their workspace across chats and restarts', async ({ dawn }, info) => {
  const python = process.env.DAWN_TEST_PYTHON
  test.skip(!python, '需要显式指定 Python 测试解释器')
  test.setTimeout(120_000)
  const { page, workspace, dir } = dawn
  expect((await page.evaluate(path => window.dawn!.invoke('setInterpreter', { language: 'python', path }), python!)).ok).toBe(true)
  await 在项目里开会话(page)
  const sessionId = await page.evaluate(async () => {
    const result = await window.dawn!.invoke('listTasks', {})
    return (result.data as TaskSummary[])[0]!.sessionId!
  })
  expect((await page.evaluate(args => window.dawn!.invoke('runInKernel', args), {
    sessionId, language: 'python',
    code: 'sample_file = "/PRIVATE_PATH/forest.csv"\ndef fit_model(x): return x\nprint("PRIVATE_OUTPUT",fit_model(42))',
  })).ok).toBe(true)
  await expect(page.locator('.turns')).toContainText('PRIVATE_OUTPUT 42')

  await expect(page.getByRole('button', { name: '项目研究笔记', exact: true })).toBeVisible({ timeout: 6000 })
  const first = await openNotes(page)
  await expect(first.note).toHaveValue(/forest\.csv.*fit_model/)
  await expect(first.note).not.toHaveValue(/PRIVATE_PATH|PRIVATE_OUTPUT/)
  const text = '林地模型的检核口径\n下一步核对独立样点。'
  await first.note.fill(text)
  await first.dialog.getByRole('button', { name: '保存研究笔记', exact: true }).click()
  await expect(first.dialog.getByRole('status')).toHaveText('研究笔记已保存在本机')
  await first.dialog.screenshot({ path: info.outputPath('project-research-notes.png') })
  await page.keyboard.press('Escape')

  await 在项目里开会话(page)
  const same = await openNotes(page)
  await expect(same.note).toHaveValue(text)
  await page.keyboard.press('Escape')
  const draft = page.locator('.conversation .composer textarea')
  await draft.fill('原有问题')
  const insert = await openNotes(page)
  await insert.dialog.getByRole('button', { name: '带入分析笔记', exact: true }).click()
  await expect(draft).toHaveValue(/原有问题[\s\S]*下一步核对独立样点/)
  await expect(page.locator('.turns')).not.toContainText('下一步核对独立样点。')

  const other = join(dir, 'research-other-project')
  mkdirSync(other)
  await page.evaluate(async workspace => {
    const reply = await window.dawn!.invoke('getProviders', {})
    const agentId = (reply.data as { agents: { agentId: string }[] }).agents[0]!.agentId
    const task = await window.dawn!.invoke('createTask', { workspace, agentId })
    if (!task.ok) throw Error(JSON.stringify(task.error))
  }, other)
  await page.reload()
  const otherProject = page.locator('.proj-list .proj-item').filter({ hasText: 'research-other-project' })
  await expect(otherProject).toBeVisible()
  if (await otherProject.locator('.proj-session-list .sess-item .row').count() === 0) await otherProject.locator('.row').first().click()
  await otherProject.locator('.proj-session-list .sess-item .row').first().click()
  const isolated = await openNotes(page)
  await expect(isolated.note).toHaveValue('')
  await isolated.note.fill('另一个项目的笔记。')
  await isolated.dialog.getByRole('button', { name: '保存研究笔记', exact: true }).click()
  await expect(isolated.dialog.getByRole('status')).toHaveText('研究笔记已保存在本机')

  const reopened = await dawn.重开()
  const original = reopened.locator('.proj-list .proj-item').filter({ hasText: workspace.split('/').at(-1)! }).filter({ hasNotText: 'research-other-project' })
  await expect(original).toBeVisible()
  if (await original.locator('.proj-session-list .sess-item .row').count() === 0) await original.locator('.row').first().click()
  await original.locator('.proj-session-list .sess-item .row').first().click()
  const restored = await openNotes(reopened)
  await expect(restored.note).toHaveValue(text)
  await restored.dialog.getByRole('button', { name: '清除项目笔记', exact: true }).click()
  await restored.dialog.getByRole('button', { name: '确认清除笔记', exact: true }).click()
  await expect(restored.note).toHaveValue('')
})
