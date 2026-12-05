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
