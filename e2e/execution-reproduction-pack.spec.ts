import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import JSZip from 'jszip'
import { expect, test, 在项目里开会话 } from './fixtures.js'
import type { TaskSummary } from '../src/protocol/index.js'

test.use({ dawnOptions: { realKernels: true } })

for (const language of ['python', 'R'] as const) {
  test(`exports one real ${language} execution with evidence and verifiable inputs`, async ({ dawn }, info) => {
    const interpreter = process.env[language === 'R' ? 'DAWN_TEST_R' : 'DAWN_TEST_PYTHON']
    test.skip(!interpreter, '需要配置真实测试解释器')
    test.setTimeout(90_000)
    const { page, app, workspace } = dawn
    const set = await page.evaluate(args => window.dawn!.invoke('setInterpreter', args), { language, path: interpreter! })
    expect(set.ok).toBe(true)
    await 在项目里开会话(page)
    const sessionId = await page.evaluate(async () => {
      const result = await window.dawn!.invoke('listTasks', {})
      return (result.data as TaskSummary[])[0]!.sessionId!
    })
    const run = async (code: string) => {
      expect((await page.evaluate(args => window.dawn!.invoke('runInKernel', args), { sessionId, language, code })).ok).toBe(true)
    }
    await run('print("EXCLUDED-EARLIER-CELL")')
    await expect(page.locator('.turns')).toContainText('EXCLUDED-EARLIER-CELL')
    const code = language === 'R' ? 'print("TARGET-CELL"); plot(c(1,3,2))'
      : 'import matplotlib.pyplot as plt\nplt.plot([1,3,2]);plt.show()\nprint("TARGET-CELL")'
    await run(code)
    await expect(page.locator('.turns')).toContainText('TARGET-CELL')
    await expect(page.locator('.turns img.kout-img').last()).toBeVisible()
    const wrongKernel = await page.evaluate(args => window.dawn!.invoke('getEnvironment', args), {
      sessionId, kernel: { language, instanceId: 'not-this-execution' },
    })
    expect(wrongKernel).toMatchObject({ ok: true, data: { captured: false } })
    const packButton = page.getByRole('button', { name: '打包本次执行', exact: true }).last()
    await packButton.waitFor({ timeout: 6000 })
    await packButton.click()
    const dialog = page.getByRole('dialog', { name: '打包本次执行', exact: true })
    const input = Buffer.from('plot,value\nA,3\n')
    await dialog.getByLabel('附加输入文件', { exact: true }).setInputFiles({ name: 'plots.csv', mimeType: 'text/csv', buffer: input })
    await dialog.screenshot({ path: info.outputPath('execution-pack.png') })
    const archive = join(workspace, 'audit-run.zip')
    await app.evaluate(({ BrowserWindow }, path) => {
      BrowserWindow.getAllWindows()[0]!.webContents.session.once('will-download', (_event, item) => item.setSavePath(path))
    }, archive)
    await dialog.getByRole('button', { name: '生成复现 ZIP', exact: true }).click()
    await expect.poll(async () => {
      if (!existsSync(archive)) return false
      try { return Boolean((await JSZip.loadAsync(readFileSync(archive))).file('manifest.json')) }
      catch { return false }
    }).toBe(true)
    const zip = await JSZip.loadAsync(readFileSync(archive))
    const manifest = JSON.parse(await zip.file('manifest.json')!.async('string'))
    expect(manifest.language).toBe(language)
    expect(manifest.status).toBe('ok')
    expect(manifest.independentVerification).toBe('not_run')
    expect(await zip.file(manifest.script)!.async('string')).toBe(code)
    expect(await zip.file(manifest.report)!.async('string')).toContain('Archive files')
    const result = await zip.file(manifest.output)!.async('string')
    expect(result).toContain('TARGET-CELL')
    expect(result).not.toContain('EXCLUDED-EARLIER-CELL')
    expect((await zip.file(manifest.plots[0])!.async('nodebuffer')).length).toBeGreaterThan(0)
    expect(await zip.file('inputs/plots.csv')!.async('nodebuffer')).toEqual(input)
    expect(JSON.parse(await zip.file(manifest.environment)!.async('string'))).toMatchObject({ language })
    const verified = []
    for (const line of (await zip.file('SHA256SUMS')!.async('string')).trim().split('\n')) {
      const [digest, path] = line.split('  ', 2)
      expect(createHash('sha256').update(await zip.file(path!)!.async('nodebuffer')).digest('hex')).toBe(digest)
      verified.push(path)
    }
    expect(verified).toEqual(Object.values(zip.files).filter(file => !file.dir && file.name !== 'SHA256SUMS').map(file => file.name).sort())
  })
}
