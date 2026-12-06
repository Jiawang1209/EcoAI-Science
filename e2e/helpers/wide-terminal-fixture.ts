import { expect, type ElectronApplication, type Page, type TestInfo } from '@playwright/test'
import { writeFileSync } from 'node:fs'

/** Full metadata is a wide-terminal contract; compact desktops prioritize tokens. */
export async function prepareWideTerminal(app: ElectronApplication, page: Page, info: TestInfo) {
  const native = () => app.evaluate(({ BrowserWindow }) => ({
    pid: process.pid, content: BrowserWindow.getAllWindows()[0]!.getContentBounds(),
  }))
  const viewport = () => page.evaluate(() => ({ width: innerWidth, height: innerHeight }))
  const before = { native: await native(), viewport: await viewport() }
  const evidence: Record<string, unknown> = { before, requestedContent: { width: 1280, height: 900 }, terminals: [] }
  const terminals = evidence.terminals as unknown[]
  const save = () => writeFileSync(info.outputPath('wide-terminal-geometry.json'), JSON.stringify(evidence, null, 2) + '\n')
  save()
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.setContentSize(1280, 900))
  await expect.poll(async () => (await native()).content.width).toBe(1280)
  await expect.poll(async () => (await viewport()).width).toBe(1280)
  const after = { native: await native(), viewport: await viewport() }
  expect(after.native.pid).toBe(before.native.pid)
  evidence.after = after; save()

  // Observe the UI's existing resize notification; never choose a different PTY.
  await page.evaluate(() => {
    const api = window.dawn! as any
    const original = api.invoke
    const observer = { terminalId: null as string | null, restore: () => { api.invoke = original } }
    ;(window as any).__wideTerminalObserver = observer
    api.invoke = function (...args: any[]) {
      if (args[0] === 'resizeTerminal') observer.terminalId = args[1].terminalId
      return Reflect.apply(original, this, args)
    }
  })
  const restore = async () => {
    if (!page.isClosed()) await page.evaluate(() => {
      ;(window as any).__wideTerminalObserver?.restore()
      delete (window as any).__wideTerminalObserver
    })
  }
  const readPty = () => page.evaluate(async () => {
    const projects = await window.dawn!.invoke('listProjects', {}) as any
    if (!projects.ok) throw new Error('Cannot list the owned fixture projects')
    const groups = await Promise.all(projects.data.map(async (project: any) => {
      const sessions = await window.dawn!.invoke('listSessions', { projectId: project.projectId }) as any
      if (!sessions.ok) throw new Error('Cannot list the owned fixture sessions')
      return sessions.data
    }))
    const activePtyIds = groups.flat().filter((session: any) => session.kind === 'pty' && session.state !== 'exited')
      .map((session: any) => session.sessionId) as string[]
    const terminalId = (window as any).__wideTerminalObserver.terminalId as string | null
    const response = terminalId ? await window.dawn!.invoke('getTerminalControl', { terminalId }) as any : null
    return { activePtyIds, terminalId, control: response?.ok ? response.data : null, viewport: { width: innerWidth, height: innerHeight } }
  })

  const wide = async (stage: string) => {
    // 110 covers the reviewed steady-state full permission/unknown-usage fields.
    const minimumColumns = 110
    let observed: Awaited<ReturnType<typeof readPty>> | undefined
    try {
      await expect.poll(async () => {
        observed = await readPty()
        return observed.control?.alive ? observed.control.cols : 0
      }).toBeGreaterThanOrEqual(minimumColumns)
    } finally {
      terminals.push({ stage, minimumColumns, ...observed, helperDoesNotSubscribeToOwner: true })
      save()
    }
    await expect(page.locator('.dock-tab.current button[aria-current="true"]')).toHaveCount(1)
    expect(observed!.activePtyIds).toContain(observed!.terminalId)
    expect(observed!.control.alive).toBe(true)
    expect(observed!.control.cols).toBeGreaterThanOrEqual(minimumColumns)
    return observed!
  }
  return Object.assign(wide, { restore })
}
