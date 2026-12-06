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

  // Observe the UI's actual IPC without changing any arguments or responses.
  await app.evaluate(({ ipcMain }) => {
    const handlers = (ipcMain as any)._invokeHandlers as Map<string, (...args: any[]) => any>
    const channel = 'dawn:workbench:invoke', original = handlers.get(channel)
    if (!original) throw new Error('Actual IPC handler is missing')
    const observer = { terminalId: null as string | null, selectionSequence: 0, resizedTerminalId: null as string | null, restore: () => {
      ipcMain.removeHandler(channel); ipcMain.handle(channel, original)
      return handlers.get(channel) === original
    } }
    ;(globalThis as any).__wideTerminalObserver = observer
    ipcMain.removeHandler(channel)
    ipcMain.handle(channel, (...args: any[]) => {
      if (args[1] === 'resizeTerminal') observer.resizedTerminalId = args[2].terminalId
      const response = original(...args)
      if (args[1] === 'selectTerminal') void Promise.resolve(response).then(result => {
        if (result?.ok) { observer.terminalId = args[2].terminalId; observer.selectionSequence++ }
      }, () => {})
      return response
    })
  })
  const restore = async () => {
    const restored = await app.evaluate(() => {
      const observer = (globalThis as any).__wideTerminalObserver
      const restored = observer.restore()
      delete (globalThis as any).__wideTerminalObserver
      return restored
    })
    evidence.ipcHandlerRestored = restored; save()
    expect(restored).toBe(true)
  }
  const mark = () => app.evaluate(() => (globalThis as any).__wideTerminalObserver.selectionSequence as number)
  const readPty = async () => {
    const selected = await app.evaluate(() => {
      const observer = (globalThis as any).__wideTerminalObserver
      return { terminalId: observer.terminalId as string | null, selectionSequence: observer.selectionSequence as number,
        resizedTerminalId: observer.resizedTerminalId as string | null }
    })
    return page.evaluate(async selected => {
      const { terminalId } = selected
      const projects = await window.dawn!.invoke('listProjects', {}) as any
      if (!projects.ok) throw new Error('Cannot list the owned fixture projects')
      const groups = await Promise.all(projects.data.map(async (project: any) => {
        const sessions = await window.dawn!.invoke('listSessions', { projectId: project.projectId }) as any
        if (!sessions.ok) throw new Error('Cannot list the owned fixture sessions')
        return sessions.data
      }))
      const activePtyIds = groups.flat().filter((session: any) => session.kind === 'pty' && session.state !== 'exited')
        .map((session: any) => session.sessionId) as string[]
      const response = terminalId ? await window.dawn!.invoke('getTerminalControl', { terminalId }) as any : null
      return { activePtyIds, ...selected, control: response?.ok ? response.data : null, viewport: { width: innerWidth, height: innerHeight } }
    }, selected)
  }

  const wide = async (stage: string, afterSelection = 0) => {
    // 110 covers the reviewed steady-state full permission/unknown-usage fields.
    const minimumColumns = 110
    let observed: Awaited<ReturnType<typeof readPty>> | undefined
    try {
      await expect.poll(async () => {
        observed = await readPty()
        return observed.selectionSequence > afterSelection && observed.resizedTerminalId === observed.terminalId
          && observed.control?.alive ? observed.control.cols : 0
      }).toBeGreaterThanOrEqual(minimumColumns)
    } finally {
      terminals.push({ stage, afterSelection, minimumColumns, ...observed, helperDoesNotSubscribeToOwner: true })
      save()
    }
    await expect(page.locator('.dock-tab.current button[aria-current="true"]')).toHaveCount(1)
    expect(observed!.activePtyIds).toContain(observed!.terminalId)
    expect(observed!.control.alive).toBe(true)
    expect(observed!.control.cols).toBeGreaterThanOrEqual(minimumColumns)
    return observed!
  }
  return Object.assign(wide, { restore, mark })
}
