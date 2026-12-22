import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import JSZip from 'jszip'
import { expect, test, 在项目里开会话 } from './fixtures.js'
import { replaceEditorSource } from './code-editor-helpers.js'

for (const language of ['python', 'R'] as const) {
  test.describe(language + ' script archive', () => {
    const fence = String.fromCharCode(96).repeat(3)
    test.use({ dawnOptions: { reply: fence + language + '\nprint(0)\n' + fence, realKernels: true, plotPython: language === 'python' ? process.env.DAWN_TEST_PYTHON : undefined } })
    test('exports matching whole-script and selected executions with a source file and explicit inputs', async ({ dawn }, info) => {
      const interpreter = language === 'R' ? process.env.DAWN_TEST_R : process.env.DAWN_TEST_PYTHON
      test.skip(!interpreter, '需要真实测试解释器')
      test.setTimeout(100_000)
      const { page, app, workspace } = dawn
      const inputPath = 'data/raw/plots.csv'
      const source = Buffer.from('plot,value\nA,3\n')
      mkdirSync(dirname(join(workspace, inputPath)), { recursive: true })
      writeFileSync(join(workspace, inputPath), source)
      const configured = await page.evaluate(args => window.dawn!.invoke('setInterpreter', args), { language, path: interpreter! })
      expect(configured.ok).toBe(true)
      await 在项目里开会话(page)
      await page.getByPlaceholder(/输入问题/).fill('打开用于科研归档的脚本')
      await page.getByRole('button', { name: '发送', exact: true }).click()
      await page.getByRole('button', { name: '在旁边编辑', exact: true }).click()
      const pane = page.getByRole('region', { name: '代码编辑区', exact: true })
      const editor = pane.getByRole('textbox', { name: '脚本代码编辑器', exact: true })
      await replaceEditorSource(editor, 'print("OLDER-DRAFT")')
      await pane.getByRole('button', { name: '运行脚本', exact: true }).click()
      await expect(pane.locator('.kout-text')).toContainText('OLDER-DRAFT')
      const selection = 'print("CURRENT-DRAFT")'
      const script = [selection, ...(language === 'R'
        ? ['print(sum(read.csv("data/raw/plots.csv")$value))', 'plot(c(1,3,2))']
        : ['import csv', 'with open("data/raw/plots.csv", encoding="utf-8") as inputs:',
          '    print(sum(int(row["value"]) for row in csv.DictReader(inputs)))', 'import matplotlib.pyplot as plt', 'plt.plot([1,3,2]); plt.show()',
        'from IPython.display import display', 'display({"text/plain": "label,value\\nwood,-3\\n"}, raw=True)'])].join('\n')
      await replaceEditorSource(editor, script)
      await pane.getByRole('button', { name: '运行脚本', exact: true }).click()
      await expect(pane.locator('.kout-text').filter({ hasText: 'CURRENT-DRAFT' })).toBeVisible()
      await expect(pane.locator('.kernel-plot-gallery img.kout-img')).toBeVisible()
      await editor.evaluate((element, length) => {
        const cm = (element as HTMLElement & { cmTile: { root: { view: { dispatch: (spec: unknown) => void } } } }).cmTile
        cm.root.view.dispatch({ selection: { anchor: 0, head: length } })
      }, selection.length)
      await pane.getByRole('button', { name: '运行选区', exact: true }).click()
      await expect(pane.getByRole('button', { name: '运行选区', exact: true })).toBeEnabled()
      await pane.getByRole('button', { name: '导出科研项目', exact: true }).click({ timeout: 6000 })
      const dialog = page.getByRole('dialog', { name: '导出科研项目', exact: true })
      await dialog.getByLabel('选择项目附件', { exact: true }).setInputFiles({ name: 'plots.csv', mimeType: 'text/csv', buffer: source })
      await dialog.getByRole('textbox', { name: '包内相对路径', exact: true }).fill(inputPath)
      await dialog.screenshot({ path: info.outputPath('research-archive.png') })
      const destination = join(workspace, 'audit-script-project.zip')
      await app.evaluate(({ BrowserWindow }, path) => {
        BrowserWindow.getAllWindows()[0]!.webContents.session.once('will-download', (_event, item) => item.setSavePath(path))
      }, destination)
      await dialog.getByRole('button', { name: '生成项目包', exact: true }).click()
      await expect.poll(async () => {
        try { return Boolean((await JSZip.loadAsync(readFileSync(destination))).file('manifest.json')) }
        catch { return false }
      }).toBe(true)
      const zip = await JSZip.loadAsync(readFileSync(destination))
      const manifest = JSON.parse(await zip.file('manifest.json')!.async('string'))
      expect(manifest.language).toBe(language)
      expect(manifest.inputs).toEqual([inputPath])
      expect(manifest.executions).toHaveLength(2)
      expect(await zip.file(manifest.script)!.async('string')).toBe(script)
      expect(await zip.file(manifest.executions[1].source)!.async('string')).toBe(selection)
      expect(await zip.file(inputPath)!.async('nodebuffer')).toEqual(source)
      const replay = info.outputPath('archive-replay')
      mkdirSync(dirname(join(replay, inputPath)), { recursive: true })
      for (const file of [manifest.script, inputPath]) writeFileSync(join(replay, file), await zip.file(file)!.async('nodebuffer'))
      const command = language === 'R' ? join(dirname(interpreter!), 'Rscript') : interpreter!
      const args = language === 'R' ? ['--vanilla', manifest.script] : [manifest.script]
      const replayOutput = execFileSync(command, args, {
        cwd: replay, encoding: 'utf8', timeout: 15_000, env: { ...process.env, MPLBACKEND: 'Agg', MPLCONFIGDIR: join(dawn.dir, 'matplotlib') },
      })
      expect(replayOutput).toContain('CURRENT-DRAFT')
      expect(replayOutput).toMatch(/^(?:\[1\] )?3$/m)
      expect(manifest.executions[0].plots).toHaveLength(1)
      expect(manifest.executions[1].plots).toEqual([])
      if (language === 'python') {
        expect(manifest.executions[0].tables).toHaveLength(1)
        expect(await zip.file(manifest.executions[0].tables[0])!.async('string')).toBe('label,value\nwood,-3\n')
      }
      expect(manifest.executions[0].environment).toBe(manifest.executions[1].environment)
      expect(JSON.parse(await zip.file(manifest.executions[0].environment)!.async('string'))).toMatchObject({ language })
      for (const execution of manifest.executions) {
        const record = await zip.file(execution.record)!.async('string')
        expect(record).toContain('CURRENT-DRAFT')
        expect(record).not.toContain('OLDER-DRAFT')
      }
      const html = await zip.file(manifest.report)!.async('string')
      expect(html).toContain('CURRENT-DRAFT')
      expect(html).toContain(manifest.executions[0].plots[0])
      const lines = (await zip.file('SHA256SUMS')!.async('string')).trim().split('\n')
      expect(lines).toHaveLength(Object.values(zip.files).filter(file => !file.dir).length - 1)
      for (const line of lines) {
        const [digest, path] = line.split('  ', 2)
        expect(createHash('sha256').update(await zip.file(path!)!.async('nodebuffer')).digest('hex')).toBe(digest)
      }
      await page.keyboard.press('Escape')
      await expect(dialog).toHaveCount(0)
      if (language === 'python') {
        const quick = join(workspace, 'audit-script.zip')
        await app.evaluate(({ BrowserWindow }, path) => {
          BrowserWindow.getAllWindows()[0]!.webContents.session.once('will-download', (_event, item) => item.setSavePath(path))
        }, quick)
        await pane.getByRole('button', { name: '导出脚本与图形 ZIP', exact: true }).click()
        await expect.poll(async () => {
          try { return Boolean((await JSZip.loadAsync(readFileSync(quick))).file('manifest.json')) }
          catch { return false }
        }).toBe(true)
        const quickZip = await JSZip.loadAsync(readFileSync(quick))
        const quickManifest = JSON.parse(await quickZip.file('manifest.json')!.async('string'))
        expect(quickManifest.inputs).toEqual([])
        expect(quickManifest.executions).toHaveLength(2)
        expect(quickManifest.executions[0].plots).toHaveLength(1)
      }
    })
  })
}
