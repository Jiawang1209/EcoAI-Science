import { createServer, type ServerResponse } from 'node:http'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test, expect } from './fixtures.js'

for (const scenario of [
  { name: 'project A to B', start: 'a', end: 'b', cancel: false },
  { name: 'project A to no project', start: 'a', end: undefined, cancel: false },
  { name: 'no project to B', start: undefined, end: 'b', cancel: false },
  { name: 'cancelled project A to B', start: 'a', end: 'b', cancel: true },
] as const) {
  test(`in-flight download retains its starting ownership: ${scenario.name}`, async ({ dawn }, testInfo) => {
    const { page, app } = dawn
    let response: ServerResponse | undefined
    const server = createServer((request, reply) => {
      if (request.url === '/ownership.csv') {
        response = reply
        reply.writeHead(200, { 'content-type': 'text/csv', 'content-disposition': 'attachment; filename=ownership.csv' })
        reply.write('a,b\n') // Hold completion until a different project has opened.
      } else reply.end('<!doctype html><title>Owned download fixture</title>')
    })
    try {
      await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
      const url = `http://127.0.0.1:${(server.address() as { port: number }).port}`
      const workspaces = { a: join(dawn.dir, 'project-a'), b: join(dawn.dir, 'project-b') }
      for (const path of Object.values(workspaces)) mkdirSync(path)
      const projects = await page.evaluate(async workspaces => {
        const providers = await window.dawn!.invoke('getProviders', {}) as any
        const agentId = providers.data.agents[0].agentId
        for (const workspace of Object.values(workspaces)) {
          const result = await window.dawn!.invoke('createTask', { agentId, workspace }) as any
          if (!result.ok) throw Error(result.error?.message)
        }
        const result = await window.dawn!.invoke('listProjects', {}) as any
        return Object.fromEntries(Object.entries(workspaces).map(([key, workspace]) => [key, result.data.find((project: any) => project.workspace === workspace).projectId])) as { a: string; b: string }
      }, workspaces)
      expect(projects.a).toEqual(expect.any(String)); expect(projects.b).toEqual(expect.any(String))
      expect(projects.a).not.toBe(projects.b)
      const open = async (project: 'a' | 'b' | undefined, suffix: string) => {
        await page.evaluate(async input => {
          const bridge = window.dawn as unknown as { web: { control(input: unknown): Promise<unknown> } }
          await bridge.web.control(input)
        }, { kind: 'open', url: url + suffix, ...(project ? { projectId: projects[project], workspace: workspaces[project] } : {}) })
      }
      await open(scenario.start, '/start')
      await expect.poll(() => app.evaluate(({ BrowserWindow }) => {
        const view = BrowserWindow.getAllWindows()[0]?.contentView.children.find(child => 'webContents' in child) as any
        return view?.webContents.getTitle()
      })).toBe('Owned download fixture')
      await app.evaluate(({ session }) => {
        session.fromPartition('persist:dawn-web-preview').once('will-download', (_event, item) => {
          const state = globalThis as typeof globalThis & { ownershipDownload: typeof item; ownershipDone?: string }
          state.ownershipDownload = item
          item.once('done', (_doneEvent, result) => { state.ownershipDone = result })
        })
      })
      await app.evaluate(({ BrowserWindow }, download) => {
        const view = BrowserWindow.getAllWindows()[0]!.contentView.children.find(child => 'webContents' in child) as any
        return view.webContents.executeJavaScript(`location.href = ${JSON.stringify(download)}`, true)
      }, url + '/ownership.csv')
      await expect.poll(() => app.evaluate(() => {
        const item = (globalThis as typeof globalThis & { ownershipDownload?: import('electron').DownloadItem }).ownershipDownload
        return item?.getState()
      })).toBe('progressing')
      expect(response).toBeDefined()
      await open(scenario.end, '/after-switch')
      await expect.poll(() => app.evaluate(({ BrowserWindow }) => {
        const view = BrowserWindow.getAllWindows()[0]!.contentView.children.find(child => 'webContents' in child) as any
        return view.webContents.getURL()
      })).toBe(url + '/after-switch')
      if (scenario.cancel) await app.evaluate(() => {
        (globalThis as typeof globalThis & { ownershipDownload: import('electron').DownloadItem }).ownershipDownload.cancel()
      })
      else response!.end('1,2\n')
      await expect.poll(() => app.evaluate(() =>
        (globalThis as typeof globalThis & { ownershipDone?: string }).ownershipDone,
      )).toBe(scenario.cancel ? 'cancelled' : 'completed')
      // Read exact project_id from the real isolated ledger, not a UI label.
      const { default: Database } = await import('better-sqlite3')
      const read = () => {
        const db = new Database(dawn.dbPath, { readonly: true })
        try { return db.prepare("SELECT project_id, status, has_error, terminal_reason FROM runs WHERE request_type LIKE 'web_download:%ownership.csv%'").all() as { project_id: string; status: string; has_error: number; terminal_reason: string | null }[] }
        finally { db.close() }
      }
      if (!scenario.cancel) await expect.poll(() => {
        try { return readFileSync(join(dawn.dir, 'downloads', 'ownership.csv'), 'utf8') } catch { return '' }
      }).toBe('a,b\n1,2\n')
      if (scenario.start) expect(read()).toEqual([{
        project_id: projects.a, status: scenario.cancel ? 'failed' : 'completed',
        has_error: scenario.cancel ? 1 : 0, terminal_reason: scenario.cancel ? 'cancelled' : null,
      }])
      else expect(read()).toEqual([])
      writeFileSync(testInfo.outputPath('ownership-result.json'), JSON.stringify({ scenario, projects, ledger: read() }, null, 2))
    } finally {
      response?.destroy(); server.closeAllConnections()
      if (server.listening) await new Promise<void>(resolve => server.close(() => resolve()))
    }
  })
}
