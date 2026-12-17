import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Locator } from '@playwright/test'
import { replaceEditorSource } from './code-editor-helpers.js'
import { expect, test, 在项目里开会话, 进坞, type DawnFixture } from './fixtures.js'

const mod = process.platform === 'darwin' ? 'Meta' : 'Control'
const left = ['left_start = 1', ...Array.from({ length: 10 }, (_, i) => '# retain line ' + i), '# original final', ''].join('\r\n')
const right = 'right_start <- 2\nprint(right_start)\n'

function source(editor: Locator) {
  return editor.evaluate(el => {
    const node = el as HTMLElement & { cmTile: { root: { view: { state: { sliceDoc: () => string } } } } }
    return node.cmTile.root.view.state.sliceDoc()
  })
}

function projectRequests(dawn: DawnFixture) {
  return (dawn.requests as { body?: { messages?: { role: string; content: unknown }[]; tools?: unknown[] } }[])
    .flatMap(({ body }) => {
      const messages = body?.messages ?? []
      if (!messages.some(message => JSON.stringify(message.content)?.includes('Rewrite the supplied scripts. Return a JSON array'))) return []
      const question = messages.find(message => message.role === 'user')?.content
      const request = typeof question === 'string' ? question : Array.isArray(question)
        ? question.map(item => item.text ?? '').join('') : ''
      return [{ context: JSON.parse(request), tools: body?.tools }]
    })
}

async function setup(dawn: DawnFixture) {
  const { page, workspace } = dawn
  const first = join(workspace, 'survey.py'), second = join(workspace, 'statistics.R')
  writeFileSync(first, left)
  writeFileSync(second, right)
  writeFileSync(join(workspace, 'private.py'), 'private_value = 123\n')
  await 在项目里开会话(page)
  await 进坞(page, '文件')
  await page.getByRole('button', { name: /^survey\.py\b/ }).click()
  await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
  const tabs = pane.getByRole('region', { name: '脚本标签', exact: true })
  const open = async (name: string) => {
    await editor.press(mod + '+p')
    const finder = pane.getByRole('region', { name: '项目脚本搜索', exact: true })
    const field = finder.getByRole('textbox', { name: '查找项目脚本名' })
    await field.fill(name)
    await field.press('Enter')
    await finder.getByRole('button', { name, exact: true }).click()
    await expect(finder).toHaveCount(0)
  }
  await open('statistics.R')
  await open('private.py')
  await tabs.getByRole('button', { name: /^survey\.py/ }).click()
  await editor.press(mod + '+Shift+p')
  const command = pane.getByRole('combobox', { name: '筛选编辑命令' })
  await command.fill('AI 多脚本改写')
  await command.press('Enter')
  const form = pane.getByRole('region', { name: 'AI 多脚本改写', exact: true })
  await expect(form.getByRole('checkbox', { name: 'survey.py', exact: true })).toBeChecked()
  await expect(form.getByRole('checkbox', { name: 'private.py', exact: true })).not.toBeChecked()
  await form.getByRole('checkbox', { name: 'statistics.R', exact: true }).check()
  const generate = async (instruction: string) => {
    await form.getByRole('textbox', { name: '多脚本修改要求', exact: true }).fill(instruction)
    await form.getByRole('button', { name: '生成多脚本改写', exact: true }).click()
  }
  return { first, second, pane, editor, tabs, form, generate }
}

test.use({ dawnOptions: { firstChunkDelayMs: 650 } })

test('reviews only chosen drafts and applies accepted script hunks with separate undo', async ({ dawn }, info) => {
  const { first, second, pane, editor, tabs, form, generate } = await setup(dawn)
  const draft = left.replace('# retain line 3', '# locally edited line')
  await replaceEditorSource(editor, draft)
  await generate('流式更新两个指标并修订末尾注释')
  await expect(form.getByLabel('流式改写建议')).toContainText('left_start')
  const review = dawn.page.getByRole('dialog', { name: '审阅多脚本改写', exact: true })
  await expect(review).toBeVisible()
  const [request] = projectRequests(dawn)
  expect(request!.context.files).toEqual([
    { id: 0, name: 'survey.py', language: 'python', text: draft },
    { id: 1, name: 'statistics.R', language: 'R', text: right },
  ])
  expect(request!.tools ?? []).toHaveLength(0)
  await expect(review.locator('[data-kind="add"]').filter({ hasText: 'left_start = 42' })).toBeVisible()
  await review.getByRole('button', { name: '后一处变更', exact: true }).click()
  await review.getByRole('checkbox', { name: '采用第 2 处变更（共 2 处）' }).uncheck()
  const secondChange = review.getByRole('checkbox', { name: 'statistics.R', exact: true })
  await secondChange.uncheck()
  await secondChange.check()
  await expect(review.locator('[data-kind="add"]').filter({ hasText: 'right_start <- 42' })).toBeVisible()
  await review.getByRole('combobox', { name: '当前差异脚本' }).selectOption({ label: 'survey.py' })
  await review.screenshot({ path: info.outputPath('project-rewrite-review.png') })
  expect(await source(editor)).toBe(draft)
  await review.getByRole('button', { name: '采用勾选的变更' }).click()
  await expect(pane.getByRole('status').filter({ hasText: '已将改写应用到 2 份草稿' })).toBeVisible()
  const revisedLeft = draft.replace('left_start = 1', 'left_start = 42')
  expect(await source(editor)).toBe(revisedLeft)
  await tabs.getByRole('button', { name: /^statistics\.R/ }).click()
  expect(await source(editor)).toBe(right.replace('right_start <- 2', 'right_start <- 42'))
  await editor.press(mod + '+z')
  expect(await source(editor)).toBe(right)
  await tabs.getByRole('button', { name: /^survey\.py/ }).click()
  expect(await source(editor)).toBe(revisedLeft)
  await editor.press(mod + '+z')
  expect(await source(editor)).toBe(draft)
  expect(readFileSync(first, 'utf8')).toBe(left)
  expect(readFileSync(second, 'utf8')).toBe(right)
})

test('rejects the whole project proposal if one source draft changes during generation', async ({ dawn }) => {
  const { editor, tabs, generate } = await setup(dawn)
  await generate('流式改写选中的脚本')
  await expect.poll(() => projectRequests(dawn).length).toBe(1)
  const changed = left.replace('left_start = 1', 'left_start = 11')
  await replaceEditorSource(editor, changed)
  const review = dawn.page.getByRole('dialog', { name: '审阅多脚本改写', exact: true })
  await expect(review).toBeVisible()
  await review.getByRole('button', { name: '采用勾选的变更' }).click()
  await expect(review.getByRole('alert')).toHaveText('项目草稿已变化，请重新生成多脚本改写')
  expect(await source(editor)).toBe(changed)
  await review.getByRole('button', { name: '取消', exact: true }).click()
  await tabs.getByRole('button', { name: /^statistics\.R/ }).click()
  expect(await source(editor)).toBe(right)
})
