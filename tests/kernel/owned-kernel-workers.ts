import { spawnSync, type ChildProcess } from 'node:child_process'

/** Only fixture-owned handles or descendants whose command still carries its private root. */
export async function stopOwnedKernelWorkers(workers: ChildProcess[], observed: number[], root: string, exits: Promise<unknown>[], drainMs = 2000) {
  const forced: number[] = []
  for (const pid of [...observed].reverse()) {
    let command = ''
    try { command = spawnSync('ps', ['-p', String(pid), '-o', 'command='], { encoding: 'utf8', timeout: 1000 }).stdout ?? '' } catch { /* Direct owned handles below need no ps. */ }
    if (command.includes(root)) try { process.kill(pid, 'SIGKILL'); forced.push(pid) } catch { /* Already exited. */ }
  }
  for (const child of workers) if (child.exitCode === null && child.signalCode === null) {
    if (process.platform === 'win32' && child.pid) {
      try { spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { timeout: 2000, stdio: 'ignore' }) } catch { /* The directly owned handle remains available. */ }
    }
    child.kill('SIGKILL')
    if (child.pid) forced.push(child.pid)
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const timedOut = await Promise.race([
      Promise.allSettled(exits).then(() => false),
      new Promise<boolean>(resolve => { timer = setTimeout(() => resolve(true), drainMs) }),
    ])
    return { forced: [...new Set(forced)], timedOut }
  } finally { clearTimeout(timer) }
}
