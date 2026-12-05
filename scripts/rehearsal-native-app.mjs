import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { killOwnedProcessTree } from '../src/runtime/process-tree.ts'

export function createInspectorRPC(socket, { timeoutMs = 5_000 } = {}) {
  let next = 0, closed = false
  const pending = new Map()
  const fail = () => {
    closed = true
    for (const record of pending.values()) { clearTimeout(record.timer); record.reject(new Error('Inspector connection closed')) }
    pending.clear()
  }
  socket.addEventListener('close', fail); socket.addEventListener('error', fail)
  socket.addEventListener('message', event => {
    let message; try { message = JSON.parse(event.data) } catch { return }
    const record = pending.get(message.id); if (!record) return
    pending.delete(message.id); clearTimeout(record.timer)
    const error = message.error ?? message.result?.exceptionDetails
    if (error) record.reject(new Error(error.exception?.description ?? error.message ?? error.text ?? JSON.stringify(error)))
    else record.resolve(message.result)
  })
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    if (closed) { reject(new Error('Inspector connection closed')); return }
    const id = ++next, timer = setTimeout(() => { pending.delete(id); reject(new Error(`Inspector ${method} deadline exceeded`)) }, timeoutMs)
    pending.set(id, { resolve, reject, timer })
    try { socket.send(JSON.stringify({ id, method, params })) } catch (error) { clearTimeout(timer); pending.delete(id); reject(error) }
  })
  return {
    call,
    async evaluate(expression) { return (await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: false }))?.result?.value },
    close() { fail(); socket.close() },
  }
}

export function isOwnedNativeRoot(row, executable, profile) {
  const option = `--user-data-dir=${profile}`, command = row.command ?? ''
  return Number.isInteger(row.pid) && row.pid > 0 && row.pid !== process.pid && command.startsWith(`${executable} `)
    && (command.includes(` ${option} `) || command.endsWith(` ${option}`)) && !/(?:^| )--type=/.test(command)
}
export function readNativeQuitEvidence(file, pid) {
  if (!existsSync(file)) throw new Error('Owned Electron disappeared without a normal quit event')
  const record = JSON.parse(readFileSync(file, 'utf8'))
  if (record.pid !== pid || record.code !== 0) throw new Error('Owned Electron quit event did not confirm its own exit 0')
  return record
}
const rows = () => execFileSync('ps', ['-Aww', '-o', 'pid=,ppid=,pgid=,lstart=,command='], { encoding: 'utf8', timeout: 1_000 }).trim().split('\n').map(line => {
  const fields = line.trim().split(/\s+/)
  return { pid: Number(fields[0]), ppid: Number(fields[1]), instance: fields.slice(3, 8).join(' '), command: fields.slice(8).join(' ') }
})
const wait = async (read, timeout = 30_000) => {
  const deadline = Date.now() + timeout
  while (true) { try { return await read() } catch (error) { if (Date.now() >= deadline) throw error; await new Promise(resolve => setTimeout(resolve, 100)) } }
}
const port = async () => {
  const server = createServer(); await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve) })
  const number = server.address().port; await new Promise(resolve => server.close(resolve)); return number
}
const electron = "process.getBuiltinModule('module').createRequire(process.execPath)('electron')"

/** Owns the original child and the production relaunch; never starts the replacement itself. */
export async function createNativeRehearsal({ executablePath, profile, env, receipt, mockKeychain = true, shellTimeoutMs = 30_000 }) {
  const executable = realpathSync(executablePath), canonicalProfile = realpathSync(profile), bundle = join(executable, '../../..')
  const nodePort = await port(); let browserPort = await port()
  while (browserPort === nodePort) browserPort = await port()
  const witnessed = new Map()
  let child, rpc, browser, page, current, observationError, log = ''
  const matching = row => isOwnedNativeRoot(row, executable, canonicalProfile)
  // Includes a misdirected relaunch into this run's backup, so failure cleanup remains owned.
  const ownedRoot = row => {
    const option = `--user-data-dir=${canonicalProfile}`, command = row.command ?? ''
    return row.pid !== process.pid && command.startsWith(`${dirname(bundle)}/`) && command.includes('/Contents/MacOS/')
      && (command.includes(` ${option} `) || command.endsWith(` ${option}`)) && !/(?:^| )--type=/.test(command)
  }
  const observe = () => {
    try {
      const table = rows(), owned = new Set(table.filter(ownedRoot).map(row => row.pid))
      for (const [pid, record] of witnessed) if (table.some(row => row.pid === pid && row.instance === record.instance && row.command === record.command)) owned.add(pid)
      let added = true
      while (added) { added = false; for (const row of table) if (owned.has(row.ppid) && !owned.has(row.pid)) { owned.add(row.pid); added = true } }
      for (const row of table) if (owned.has(row.pid)) witnessed.set(row.pid, row)
      return table.filter(row => witnessed.get(row.pid)?.instance === row.instance && witnessed.get(row.pid)?.command === row.command)
    } catch (error) { observationError = error; return [] }
  }
  const timer = setInterval(observe, 50); timer.unref()
  const disconnect = () => { rpc?.close(); rpc = undefined }
  const connect = async (expectedVersion, expectedPid) => {
    const target = await wait(async () => {
      const list = await (await fetch(`http://127.0.0.1:${nodePort}/json/list`, { signal: AbortSignal.timeout(1_000) })).json()
      if (!list[0]?.webSocketDebuggerUrl) throw new Error('Owned Electron inspector not ready')
      return list[0]
    })
    const socket = new WebSocket(target.webSocketDebuggerUrl)
    let deadline
    try { await Promise.race([once(socket, 'open'), new Promise((_, reject) => { deadline = setTimeout(() => reject(new Error('Inspector socket open deadline exceeded')), 5_000) })]) }
    catch (error) { socket.close(); throw error }
    finally { clearTimeout(deadline) }
    rpc = createInspectorRPC(socket)
    const actual = await wait(() => rpc.evaluate(`(()=>{const{app}=${electron};return{pid:process.pid,version:app.getVersion(),profile:app.getPath('userData'),executable:process.execPath,packaged:app.isPackaged,mockKeychain:app.commandLine.hasSwitch('use-mock-keychain')}})()`))
    if (actual.pid !== expectedPid || actual.version !== expectedVersion || !actual.packaged || realpathSync(actual.profile) !== canonicalProfile || realpathSync(actual.executable) !== executable || actual.mockKeychain !== mockKeychain) throw new Error('Restarted Electron identity did not match the owned package/profile')
    const quitFile = join(canonicalProfile, `rehearsal-quit-${actual.pid}.json`)
    if (!browser?.isConnected()) browser = await wait(() => chromium.connectOverCDP(`http://127.0.0.1:${browserPort}`))
    page = await wait(async () => { const found = browser.contexts()[0]?.pages()[0]; if (!found) throw new Error('Owned application window not ready'); return found })
    const shellWaitStarted = performance.now()
    await page.locator('.app-shell:visible').waitFor({ timeout: shellTimeoutMs })
    receipt.nativeShellReadiness ??= []
    receipt.nativeShellReadiness.push({ pid: actual.pid, budgetMs: shellTimeoutMs, elapsedMs: performance.now() - shellWaitStarted, scope: 'DOM wait after CDP page discovery, not total cold-process startup' })
    const wantedPage = realpathSync(join(bundle, 'Contents/Resources/app/dist/ui/index.html'))
    if (realpathSync(fileURLToPath(page.url())) !== wantedPage) throw new Error('Window did not belong to the owned package')
    // Register after application/window startup, rather than in the bootstrap inspector realm.
    await rpc.evaluate(`(()=>{if(globalThis.__ecoaiRehearsalQuitObserver!==${JSON.stringify(quitFile)}){const{app}=${electron};app.once('quit',(_,code)=>process.getBuiltinModule('fs').writeFileSync(${JSON.stringify(quitFile)},JSON.stringify({pid:process.pid,code}),{mode:384}));globalThis.__ecoaiRehearsalQuitObserver=${JSON.stringify(quitFile)}}return true})()`)
    current = { ...actual, quitFile }; receipt.nativeProcesses ??= []
    if (!receipt.nativeProcesses.some(record => record.pid === actual.pid)) receipt.nativeProcesses.push(actual)
    return { page, identity: actual }
  }
  return {
    async launch(version) {
      child = spawn(executable, [`--inspect=127.0.0.1:${nodePort}`, `--remote-debugging-port=${browserPort}`, `--user-data-dir=${canonicalProfile}`, ...(mockKeychain ? ['--use-mock-keychain'] : [])], { env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] })
      child.stdout.on('data', bytes => { log = (log + bytes).slice(-4_000_000) }); child.stderr.on('data', bytes => { log = (log + bytes).slice(-4_000_000) })
      child.on('error', error => { observationError = error })
      return connect(version, child.pid)
    },
    beforeInstall() { disconnect() },
    async relaunched(version) {
      await wait(async () => { if (child.exitCode === null && child.signalCode === null) throw new Error('Original Electron has not exited'); if (child.exitCode !== 0 || child.signalCode) throw new Error('Original Electron did not exit normally'); return true }, 120_000)
      receipt.originalExit = { pid: child.pid, code: child.exitCode, signal: child.signalCode }
      const next = await wait(async () => { const roots = rows().filter(ownedRoot).filter(row => row.pid !== child.pid); if (roots.length !== 1) throw new Error('Automatic relaunch has no unique owned process'); return roots[0] }, 60_000)
      try { await browser?.close() } catch {} // Old CDP is already disconnected by the real exit.
      return connect(version, next.pid)
    },
    async metadata() {
      if (!rpc) { if (!current) throw new Error('No verified inspector'); await connect(current.version, current.pid) }
      return rpc.evaluate(`(()=>{const{app}=${electron};return{pid:process.pid,version:app.getVersion(),profile:app.getPath('userData')}})()`)
    },
    async close() {
      if (!current) return
      const closing = current
      if (!rows().some(row => row.pid === closing.pid && matching(row))) {
        disconnect()
        const record = readNativeQuitEvidence(closing.quitFile, closing.pid)
        receipt.nativeCloses ??= []; receipt.nativeCloses.push(record); current = undefined
        return
      }
      if (!rpc) { await connect(closing.version, closing.pid) }
      await rpc.evaluate(`setTimeout(()=>${electron}.app.quit(),50);true`)
      disconnect() // An attached Node debugger can hold process exit.
      await wait(async () => { if (rows().some(row => row.pid === closing.pid && matching(row))) throw new Error('Owned Electron did not quit'); return true }, 10_000)
      const record = readNativeQuitEvidence(closing.quitFile, closing.pid)
      receipt.nativeCloses ??= []; receipt.nativeCloses.push(record)
      try { await browser?.close() } catch {}; browser = undefined; current = undefined
    },
    async cleanup() {
      const errors = []
      try { await this.close() } catch (error) { errors.push(error) }
      disconnect(); clearInterval(timer)
      const remaining = observe()
      if (remaining.length) {
        receipt.forcedRescues = remaining.map(row => row.pid)
        for (const root of rows().filter(ownedRoot)) killOwnedProcessTree({ pid: root.pid, kill: signal => process.kill(root.pid, signal) })
        for (const record of remaining) if (rows().some(row => row.pid === record.pid && row.instance === record.instance && row.command === record.command)) { try { process.kill(record.pid, 'SIGKILL') } catch {} }
        try { await wait(async () => { if (observe().length) throw new Error('Owned native processes remained'); return true }, 5_000) } catch (error) { errors.push(error) }
        errors.push(new Error('Owned native application required forced rescue'))
      }
      try { await browser?.close() } catch {}
      receipt.nativeObserved = [...witnessed.values()]; receipt.nativeRemaining = observe(); receipt.nativeLog = log
      if (observationError) errors.push(observationError)
      if (errors.length) throw new AggregateError(errors, 'Native rehearsal cleanup failed')
    },
  }
}
