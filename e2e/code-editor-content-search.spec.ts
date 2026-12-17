import { readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { replaceEditorSource } from './code-editor-helpers.js'
import { expect, test, 在项目里开会话, 进坞 } from './fixtures.js'

test('searches live drafts and unopened project script contents and validates the source before jumping', async ({ dawn }, info) => {
  const { page, workspace } = dawn
  const local = join(workspace, 'survey.py')
  const external = join(workspace, 'assessment.R')
  const diskOriginal = '# dated\n# trial[4] from a saved version\n'
  writeFileSync(local, diskOriginal)
  writeFileSync(external, '# assessment\r\nvalue <- "TRIAL[4]"\r\n')
  writeFileSync(join(workspace, 'table.csv'), 'trial[4]\n')
  const borrowed = join(dirname(workspace), 'outside-script.py')
  writeFileSync(borrowed, 'trial[4]')
  if (process.platform !== 'win32') symlinkSync(borrowed, join(workspace, 'outside-link.py'))
  await 在项目里开会话(page)
  await 进坞(page, '文件')
  await page.getByRole('button', { name: /^survey\.py/ }).click()
  await page.getByRole('button', { name: '编辑脚本', exact: true }).click()
  const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
  const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
  const finder = pane.getByRole('region', { name: '项目脚本搜索', exact: true })
  const draft = '# unsaved survey\n# changed in this editor\nvalue = "🌱 trial[4]"'
  await replaceEditorSource(editor, draft)
  await editor.press((process.platform === 'darwin' ? 'Meta' : 'Control') + '+p')
  await finder.getByRole('checkbox', { name: '查找正文', exact: true }).check()
  await finder.getByRole('textbox', { name: '查找脚本正文' }).fill('trial[4]')
  const search = finder.getByRole('button', { name: '搜索', exact: true })
  await search.click()
  const draftHit = finder.getByRole('button', { name: /survey\.py.*L3.*🌱 trial\[4\]/ })
  const diskHit = finder.getByRole('button', { name: /assessment\.R.*L2.*TRIAL\[4\]/ })
  await expect(draftHit).toBeVisible()
  await expect(diskHit).toBeVisible()
  await expect(finder.getByText(/from a saved version|outside-link|table\.csv/)).toHaveCount(0)
  await pane.screenshot({ path: info.outputPath('script-content-search.png') })

  const newest = '# moved below\r\n# validation\r\n# second line\r\nvalue <- "TRIAL[4]"\r\n'
  writeFileSync(external, newest)
  await diskHit.click()
  await expect(finder.getByRole('alert')).toHaveText('脚本正文已变化，请重新搜索')
  await expect(editor).toContainText('unsaved survey')
  await draftHit.click()
  const currentLine = pane.getByRole('button', { name: '跳转到行', exact: true })
  await expect(currentLine).toHaveText('L3')
  const column = () => editor.evaluate(element => {
    const node = element as HTMLElement & { cmTile: { root: { view: { state: {
      selection: { main: { head: number } }; doc: { lineAt: (pos: number) => { from: number } }
    } } } } }
    const { doc, selection } = node.cmTile.root.view.state
    return selection.main.head - doc.lineAt(selection.main.head).from
  })
  expect(await column()).toBe('value = "🌱 '.length)

  await editor.press((process.platform === 'darwin' ? 'Meta' : 'Control') + '+p')
  await finder.getByRole('checkbox', { name: '查找正文', exact: true }).check()
  await finder.getByRole('textbox', { name: '查找脚本正文' }).fill('trial[4]')
  await search.click()
  await finder.getByRole('button', { name: /assessment\.R.*L4.*TRIAL\[4\]/ }).click()
  await expect(currentLine).toHaveText('L4')
  await expect(editor).toContainText('moved below')
  expect(await column()).toBe('value <- "'.length)
  expect(readFileSync(local, 'utf8')).toBe(diskOriginal)
})
