import { expect, it } from 'vitest'
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { collectTree } from '../../src/runtime/process-tree.js'

const r = process.env.ECOAI_TEST_KERNEL_R, python = process.env.ECOAI_TEST_KERNEL_PYTHON
const alive = (pid: number) => { try { process.kill(pid, 0); return true } catch { return false } }
let sequence = 0
async function wave(language: 'R' | 'python', executable: string, count: number) {
  const waveId = ++sequence
  const parentRoot = mkdtempSync(join(tmpdir(), 'ecoai-kernel-wave-'))
  const workers = Array.from({ length: count }, () => {
    const child = spawn(process.execPath, ['--import', 'tsx', fileURLToPath(new URL('./run-isolated-kernel.ts', import.meta.url)), language, executable, parentRoot], { stdio: ['ignore', 'pipe', 'pipe', 'ipc'] })
    const messages: any[] = [], output = { stdout: '', stderr: '' }
    child.on('message', message => messages.push(message))
    child.stdout!.on('data', data => { output.stdout = (output.stdout + data).slice(-16000) })
    child.stderr!.on('data', data => { output.stderr = (output.stderr + data).slice(-16000) })
    const exit = new Promise<{ code: number | null; signal: string | null }>((resolve, reject) => {
      child.once('exit', (code, signal) => resolve({ code, signal })); child.once('error', reject)
    })
    void exit.catch(() => {})
    return { child, messages, output, exit }
  })
  const observed = new Set<number>()
  const observe = () => { for (const worker of workers) if (worker.child.exitCode === null && worker.child.pid) for (const pid of collectTree(worker.child.pid).pids) observed.add(pid) }
  const monitor = setInterval(observe, 500)
  let deadline: ReturnType<typeof setTimeout> | undefined
  try {
    const preparedUntil = Date.now() + 15000
    while (workers.some(worker => !worker.messages.some(message => message.kind === 'prepared'))) {
      if (Date.now() > preparedUntil || workers.some(worker => worker.child.exitCode !== null)) throw new Error('Worker preparation failed: ' + JSON.stringify(workers.map(worker => worker.output)))
      await new Promise(resolve => setTimeout(resolve, 20))
    }
    const releasedAt = Date.now()
    workers.forEach(worker => worker.child.send('go'))
    const exits = await Promise.race([Promise.all(workers.map(worker => worker.exit)), new Promise<never>((_, reject) => { deadline = setTimeout(() => reject(new Error('Owned kernel workers timed out')), 60000) })])
    const results = workers.map(worker => worker.messages.find(message => message.kind === 'result'))
    const evidence = { language, executable, count, releasedAt, exits, results, failures: workers.flatMap(worker => worker.messages.filter(message => message.kind === 'failure')), outputs: workers.map(worker => worker.output) }
    const evidenceDir = process.env.ECOAI_KERNEL_EVIDENCE_DIR
    if (evidenceDir) writeFileSync(join(evidenceDir, `wave-${language}-${waveId}.json`), JSON.stringify(evidence, null, 2))
    expect(exits, JSON.stringify(evidence)).toEqual(Array.from({ length: count }, () => ({ code: 0, signal: null })))
    expect(results.every(Boolean)).toBe(true)
    expect(new Set(results.map(result => result.workerPid)).size).toBe(count)
    expect(new Set(results.map(result => result.kernelPid)).size).toBe(count)
    expect(new Set(results.flatMap(result => result.ports)).size).toBe(count * 5)
    for (const result of results) {
      expect(result.rootExists).toBe(false); expect(existsSync(result.root)).toBe(false)
      expect(result.text).toMatch(/OWNED_KERNEL_OK\s+\d+\s+42/)
      expect(alive(result.kernelPid)).toBe(false)
      expect(result.startedAt).toBeGreaterThanOrEqual(releasedAt)
    }
    if (count > 1) expect(Math.max(...results.map(result => result.startedAt))).toBeLessThan(Math.min(...results.map(result => result.finishedAt)))
  } finally {
    clearTimeout(deadline); clearInterval(monitor); observe()
    const forced: number[] = []
    for (const pid of [...observed].reverse()) if (alive(pid)) {
      const command = spawnSync('ps', ['-p', String(pid), '-o', 'command='], { encoding: 'utf8' }).stdout ?? ''
      if (command.includes(parentRoot)) { try { process.kill(pid, 'SIGKILL'); forced.push(pid) } catch { /* Already exited. */ } }
    }
    await Promise.allSettled(workers.map(worker => worker.exit))
    rmSync(parentRoot, { recursive: true, force: true })
    const evidenceDir = process.env.ECOAI_KERNEL_EVIDENCE_DIR
    if (evidenceDir) writeFileSync(join(evidenceDir, `cleanup-${language}-${waveId}.json`), JSON.stringify({ parentRoot, rootExists: existsSync(parentRoot), forced,
      workers: workers.map(worker => ({ pid: worker.child.pid, exitCode: worker.child.exitCode, signalCode: worker.child.signalCode, messages: worker.messages, output: worker.output })) }, null, 2))
  }
}

it.skipIf(!python)('executes a real isolated Python kernel and exits normally', async () => { await wave('python', python!, 1) }, 90000)
it.skipIf(!r)('executes a real isolated R kernel through the explicit interpreter', async () => { await wave('R', r!, 1) }, 90000)
it.skipIf(!r)('starts three independent R host processes together for two waves', async () => { for (let i = 0; i < 2; i++) await wave('R', r!, 3) }, 150000)
