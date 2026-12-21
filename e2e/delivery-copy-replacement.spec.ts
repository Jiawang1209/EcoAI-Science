import { existsSync, lstatSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { test, expect, 在项目里开会话, 进坞 } from './fixtures.js'
import type { DeliveryRecord } from '../src/protocol/delivery.js'
import { withDeadline } from '../tests/runtime/cli/cleanup-deadline.js'

test.use({ dawnOptions: { gitInit: true } })
test('交付副本变成FIFO后明确部分交付且界面仍可使用', async ({ dawn }, testInfo) => {
  test.skip(process.platform === 'win32' || !existsSync('/usr/bin/python3'), 'Requires a local POSIX FIFO and private Python fixture')
  const { page, app, workspace } = dawn
  await page.evaluate(async () => {
    for (const [op, request] of [['setInterpreter', { language: 'python', path: '/usr/bin/python3' }], ['setPermissionMode', { mode: 'allow-all' }]] as const) {
      const reply = await window.dawn!.invoke(op, request as never)
      if (!reply.ok) throw new Error(JSON.stringify(reply))
    }
  })
  await 在项目里开会话(page)
  const composer = page.locator('main.main').getByPlaceholder(/输入问题/)
  await composer.fill('演示科研分析交付：本地合成数据，不联网、不安装。')
  await composer.press('Enter')
  await expect(page.locator('.turns').getByText(/合成草地分析案例已运行/)).toBeVisible({ timeout: 40_000 })
  const hash = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex')
  const sources = ['analysis/run_analysis.py', 'results/model.csv']
  const before = Object.fromEntries(sources.map(path => [path, hash(join(workspace, path))]))
  // Replace only the exact private delivery copy immediately before the real
  // production open. The old blocking flag is rescued before entering open, so
  // a regression fails the flag assertion without hanging the Electron fixture.
  await app.evaluate((_electron, workspace) => {
    const fs = process.getBuiltinModule('fs')! as any, cp = process.getBuiltinModule('child_process')!, modules = process.getBuiltinModule('module')!
    const physical = fs.realpathSync(workspace), original = fs.openSync
    const observations: unknown[] = []
    fs.openSync = function (...args: any[]) {
      const path = args[0], flags = args[1]
      if (!observations.length && typeof path === 'string' && path.startsWith(physical + '/outputs/delivery/') && path.endsWith('/files/analysis/run_analysis.py') && typeof flags === 'number') {
        fs.rmSync(path); cp.execFileSync('mkfifo', [path], { timeout: 1000 })
        const nonblocking = !!(flags & fs.constants.O_NONBLOCK)
        observations.push({ path, flags, nonblocking, fifoBeforeOpen: fs.lstatSync(path).isFIFO(), rescued: !nonblocking, pid: process.pid })
        if (!nonblocking) throw new Error('Private fixture prevented a blocking FIFO open')
      }
      return Reflect.apply(original, this, args)
    }
    modules.syncBuiltinESMExports()
    ;(globalThis as any).__ecoaiDeliveryCopyProbe = { observations, restore: () => { fs.openSync = original; modules.syncBuiltinESMExports() } }
  }, workspace)
  try {
    await 进坞(page, '分析结果')
    const panel = page.getByRole('region', { name: '分析交付', exact: true })
    await panel.getByLabel('产物操作菜单', { exact: true }).click()
    await panel.getByRole('button', { name: '整理交付', exact: true }).click()
    for (const name of ['run_analysis.py', 'model.csv', 'summary.json']) await panel.getByRole('checkbox', { name: new RegExp(name.replaceAll('.', '[.]')) }).check()
    await panel.getByRole('button', { name: '下一步', exact: true }).click()
    await panel.getByLabel('交付名称', { exact: true }).fill('副本类型变化私有回归')
    await panel.getByRole('button', { name: '开始整理', exact: true }).click()
    await expect(panel.getByRole('button', { name: '阅读分析报告', exact: true })).toBeVisible({ timeout: 30_000 })
    const records = await page.evaluate(async () => {
      const tasks = await window.dawn!.invoke('listTasks', {}) as { ok: boolean; data: { sessionId: string }[] }
      if (!tasks.ok || tasks.data.length !== 1) throw new Error(JSON.stringify(tasks))
      const reply = await window.dawn!.invoke('listAnalysisDeliveries', { sessionId: tasks.data[0]!.sessionId }) as { ok: boolean; data: { records: DeliveryRecord[] } }
      if (!reply.ok) throw new Error(JSON.stringify(reply))
      return reply.data.records
    })
    expect(records).toHaveLength(1)
    const record = records[0]!
    expect(record.state).toBe('partial')
    expect(record.gaps.join('\n')).toMatch(/交付副本已不可用.*不是普通文件/)
    const report = readFileSync(join(workspace, record.directory, '分析报告.md'), 'utf8')
    expect(report).not.toContain('(files/analysis/run_analysis.py)')
    expect(report).toContain('(files/results/model.csv)')
    const observations = await app.evaluate(() => (globalThis as any).__ecoaiDeliveryCopyProbe.observations) as { path: string; nonblocking: boolean; fifoBeforeOpen: boolean; rescued: boolean; pid: number }[]
    expect(observations).toHaveLength(1)
    expect(observations[0]).toMatchObject({ nonblocking: true, fifoBeforeOpen: true, rescued: false })
    expect(lstatSync(observations[0]!.path).isFIFO()).toBe(true)
    const after = Object.fromEntries(sources.map(path => [path, hash(join(workspace, path))]))
    expect(after).toEqual(before)
    await panel.getByRole('button', { name: '阅读分析报告', exact: true }).click()
    const warning = page.locator('.delivery-preview').getByText(/交付副本已不可用/).last()
    await warning.scrollIntoViewIfNeeded()
    await expect(warning).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('fifo-partial-report.png') })
    await page.locator('.delivery-preview').getByRole('button', { name: '收起预览', exact: true }).click()
    await expect(panel.getByRole('button', { name: '阅读分析报告', exact: true })).toBeVisible()
    writeFileSync(testInfo.outputPath('fifo-delivery.json'), JSON.stringify({ observations, before, after, record }, null, 2))
  } finally {
    await withDeadline(app.evaluate(() => { (globalThis as any).__ecoaiDeliveryCopyProbe?.restore(); delete (globalThis as any).__ecoaiDeliveryCopyProbe }), 1000)
  }
})
