import { killOwnedProcessTree } from '../src/runtime/process-tree.ts'
import { execFileSync } from 'node:child_process'

// An exited root cannot establish ownership through its numeric PID again.
// Retain witnessed instances while the rehearsal runs, including detached jobs.
export function trackHandoffProcesses(child) {
  const known = new Map()
  const rootAlive = () => child.exitCode === null && child.signalCode === null
  const table = () => {
    try {
      return execFileSync('ps', ['-A', '-o', 'pid=,ppid=,lstart='], { encoding: 'utf8', timeout: 1_000 })
        .trim().split('\n').map(line => {
          const [pid, ppid, ...started] = line.trim().split(/\s+/)
          return { pid: Number(pid), ppid: Number(ppid), instance: started.join(' ') }
        }).filter(row => row.pid > 0 && row.instance)
    } catch { return undefined }
  }
  const refresh = () => {
    const rows = table()
    if (!rows) return { live: [], unknown: [-1] }
    const current = new Map(rows.map(row => [row.pid, row]))
    const owned = new Set([...known].filter(([pid, instance]) => current.get(pid)?.instance === instance).map(([pid]) => pid))
    if (!rootAlive()) owned.delete(child.pid)
    else if (current.has(child.pid)) { owned.add(child.pid); known.set(child.pid, current.get(child.pid).instance) }
    let added = true
    while (added) {
      added = false
      for (const row of rows) if (!owned.has(row.pid) && owned.has(row.ppid)) {
        owned.add(row.pid); known.set(row.pid, row.instance); added = true
      }
    }
    return {
      // Root lifetime belongs to ChildProcess, not a later process with that PID.
      live: [...known].filter(([pid, instance]) => pid !== child.pid && current.get(pid)?.instance === instance).map(([pid]) => pid),
      unknown: [...known].filter(([pid, instance]) => pid !== child.pid && current.has(pid) && current.get(pid).instance !== instance).map(([pid]) => pid),
    }
  }
  refresh()
  const timer = setInterval(refresh, 50); timer.unref()
  return {
    refresh,
    killWitnessed() {
      // Never signal a historical group or a PID whose instance no longer matches.
      for (const pid of refresh().live.reverse()) {
        try { process.kill(pid, 'SIGKILL') } catch {}
      }
    },
    stop() { clearInterval(timer) },
  }
}

const alive = child => child.exitCode === null && child.signalCode === null
const waitForExit = child => new Promise((resolve, reject) => {
  if (!alive(child)) { resolve(); return }
  const done = () => { clearTimeout(timer); resolve() }
  const timer = setTimeout(() => {
    child.off('close', done)
    reject(new Error('Owned rehearsal app did not exit in 2 seconds'))
  }, 2_000)
  child.once('close', done)
})

export function ownHandoffApp(app) {
  const child = app.process(), owned = trackHandoffProcesses(child)
  let closing
  return () => closing ??= (async () => {
  owned.refresh()
  const waitForOwnedExit = async () => {
    await waitForExit(child)
    const deadline = Date.now() + 2_000
    while (true) {
      const state = owned.refresh()
      if (state.unknown.length) throw new Error('Owned rehearsal process identity unavailable or changed; refusing to signal unknown instances')
      if (!state.live.length) return
      if (Date.now() >= deadline) throw new Error('Owned rehearsal descendants remained after app exit')
      await new Promise(resolve => setTimeout(resolve, 25))
    }
  }
  let timer
  try {
    await Promise.race([
      app.close(),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Rehearsal app did not close in 10 seconds')), 10_000) }),
    ])
    await waitForOwnedExit()
  } catch (error) {
    // Rescue only this launch's process tree. Forced cleanup still fails the rehearsal.
    if (alive(child)) killOwnedProcessTree(child)
    owned.killWitnessed()
    try { await waitForOwnedExit() }
    catch (exitError) { throw new AggregateError([error, exitError], 'Rehearsal app cleanup failed') }
    throw error
  } finally { clearTimeout(timer); owned.stop() }
  })()
}
