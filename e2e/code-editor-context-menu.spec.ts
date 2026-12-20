import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, 在项目里开会话, 进坞, type DawnFixture } from './fixtures.js'

const mod = process.platform === 'darwin' ? 'Meta' : 'Control'

async function openScript(dawn: DawnFixture, name: string, text: string) {
  const { page, workspace } = dawn
  const path = join(workspace, name)
  writeFileSync(path, text)
  await 在项目里开会话(page)
  await 进坞(page, '文件')
  await page.getByRole('button', { name: new RegExp('^' + name.replace('.', '\\.') + '\\b') }).click()
  await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  return {
    path, pane, editor: pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true }),
    menu: page.getByRole('menu', { name: '代码操作', exact: true }),
    chat: page.locator('.conversation .composer textarea'),
  }
}

test.describe('cursor generation from the script menu', () => {
  test.use({ dawnOptions: { realKernels: true, reply: '```python\nvalue = value + 21\n```' } })

  test('hands off a fixed cursor line, reviews insertion, and executes the edited CRLF draft', async ({ dawn }, info) => {
    const { page } = dawn
    const executable = process.env.DAWN_TEST_PYTHON
    test.skip(!executable, '需要真实 Python 内核')
    expect((await page.evaluate(path => window.dawn!.invoke('setInterpreter', { language: 'python', path }), executable!)).ok).toBe(true)
    const original = 'value = 21\r\nprint(value)\r\n'
    const { path, pane, editor, menu, chat } = await openScript(dawn, 'cursor.py', original)
    await chat.fill('请将结果增加 21')
    await editor.locator('.cm-line').first().click({ button: 'right', position: { x: 28, y: 8 } })
    await expect(menu).toBeVisible()
    await page.screenshot({ path: info.outputPath('script-context-menu.png'), animations: 'disabled' })
    await menu.getByRole('menuitem', { name: '在此生成代码', exact: true }).click()
    const attached = await chat.inputValue()
    expect(attached).toContain('请将结果增加 21')
    expect(attached).toContain('L2')
    expect(attached).toContain('value = 21\nprint(value)')
    await expect(page.getByRole('button', { name: '查看差异', exact: true })).toHaveCount(0)

    await editor.locator('.cm-line').nth(1).click()
    await editor.press('Shift+F10')
    await menu.getByRole('menuitem', { name: '在此生成代码', exact: true }).click()
    await expect(pane.getByRole('alert')).toContainText('输入框已有脚本请求')
    await expect(chat).toHaveValue(attached)
    await page.getByRole('button', { name: '发送', exact: true }).click()
    await page.getByRole('button', { name: '查看差异', exact: true }).click()
    const review = page.getByRole('dialog', { name: '审阅脚本修改', exact: true })
    await expect(review).toContainText('插入位置 L2')
    await expect(review.locator('[data-kind="add"]')).toHaveText(/value = value \+ 21/)
    await expect(review.locator('[data-kind="del"]')).toHaveCount(0)
    await review.getByRole('button', { name: '应用到原脚本', exact: true }).click()
    await expect(editor.locator('.cm-line')).toHaveText(['value = 21', 'value = value + 21', 'print(value)', ''])
    await pane.getByRole('button', { name: '运行脚本', exact: true }).click()
    await expect(pane.getByRole('region', { name: '运行结果', exact: true }).locator('.kout-text')).toContainText('42', { timeout: 20_000 })
    await editor.press(mod + '+z')
    await expect(editor.locator('.cm-line')).toHaveText(['value = 21', 'print(value)', ''])
    expect(readFileSync(path, 'utf8')).toBe(original)
  })
})

test('keeps selected code through right click and uses the keyboard menu for clipboard edits', async ({ dawn }) => {
  const { page } = dawn
  const { editor, menu, chat } = await openScript(dawn, 'selected.R', 'print(21)\n')
  // Keep clipboard traffic within the fixture window.
  await page.evaluate(() => {
    let value = ''
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      async writeText(next: string) { value = next },
      async readText() { return value },
    } })
  })
  const item = (name: string) => menu.getByRole('menuitem', { name, exact: true })
  await editor.press(mod + '+a')
  await editor.locator('.cm-line').first().click({ button: 'right', position: { x: 28, y: 8 } })
  await item('剪切').click()
  await expect(editor).toHaveText('')
  await editor.press('Shift+F10')
  await item('粘贴').click()
  await expect(editor.locator('.cm-line')).toHaveText(['print(21)', ''])
  await editor.press('Shift+F10')
  await item('撤销').click()
  await expect(editor).toHaveText('')
  await editor.press('Shift+F10')
  await item('重做').click()
  await expect(editor.locator('.cm-line')).toHaveText(['print(21)', ''])
  await editor.press(mod + '+a')
  await editor.locator('.cm-line').first().click({ button: 'right', position: { x: 28, y: 8 } })
  await item('添加到对话').click()
  const quotes = page.locator('.conversation .composer').getByLabel('待发引用', { exact: true })
  await expect(quotes).toContainText('selected.R · L1')
  await expect(quotes).toContainText('print(21)')
  await expect(chat).toBeFocused()
  await expect(chat).toHaveValue('')
  await quotes.getByRole('button', { name: '移除引用 1', exact: true }).click()
  await expect(quotes).toHaveCount(0)
  await expect(editor.locator('.cm-line')).toHaveText(['print(21)', ''])
})

test('uses selection tools beside code and in the context menu without changing the source', async ({ dawn }) => {
  const { page } = dawn
  const { path, pane, editor, menu } = await openScript(dawn, 'selection.py', 'print(42)\n')
  await editor.locator('.cm-line').first().click()
  await editor.press('Home')
  await editor.press('Shift+End')
  const toolbar = pane.getByRole('toolbar', {name:'AI 操作'})
  await expect(toolbar).toBeInViewport({timeout:4000})
  await toolbar.getByRole('button', {name:'解释代码'}).click()
  const explanation = page.getByRole('region', {name:'代码说明'})
  await expect(explanation).toContainText('EcoAI')
  expect(JSON.stringify(dawn.chatRequests.at(-1))).toContain('print(42)')
  await explanation.getByRole('button',{name:'关闭',exact:true}).click()
  await editor.press('Shift+F10')
  for (const name of ['改写选区','优化选区','解释代码','添加到对话'])
    await expect(menu.getByRole('menuitem',{name,exact:true})).toBeVisible()
  await menu.getByRole('menuitem', {name:'优化选区'}).click()
  await expect(page.getByRole('textbox', { name:'选区改写要求' })).toHaveValue(/优化/)
  await page.keyboard.press('Escape')
  await expect(editor).toContainText('print(42)')
  expect(readFileSync(path,'utf8')).toBe('print(42)\n')
})
