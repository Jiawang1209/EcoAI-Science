import { expect, it } from 'vitest'
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Never run a potentially blocking FIFO open in the Vitest process. The parent
// bounds and reaps its exact Node child before deleting the private workspace.
for (const kind of ['normal', 'fifo'] as const) it(`organizes a ${kind} delivery copy without blocking or changing inputs`, async context => {
  if (kind === 'fifo' && process.platform === 'win32') { context.skip(); return }
  const root = mkdtempSync(join(tmpdir(), 'ecoai-delivery-copy-'))
  let child: ReturnType<typeof spawn> | undefined, closed: Promise<{ code: number | null; signal: NodeJS.Signals | null }> | undefined, timer: ReturnType<typeof setTimeout> | undefined
  try {
    const source = 'raise Exception("must not execute during organization")\n', result = 'n,value\n3,42\n'
    const hash = (text: string) => createHash('sha256').update(text).digest('hex')
    mkdirSync(join(root, 'analysis')); mkdirSync(join(root, 'results'))
    writeFileSync(join(root, 'analysis/run.py'), source); writeFileSync(join(root, 'results/model.csv'), result)
    child = spawn(process.execPath, ['--import', import.meta.resolve('tsx'), fileURLToPath(new URL('./fixtures/copy-replacement-worker.ts', import.meta.url)), root, kind], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] })
    let stdout = '', stderr = '', timedOut = false
    child.stdout!.on('data', data => { stdout += String(data) }); child.stderr!.on('data', data => { stderr += String(data) })
    child.on('error', error => { stderr += error.message })
    closed = new Promise<{ code: number | null; signal: NodeJS.Signals | null }>(resolve => child!.once('close', (code, signal) => resolve({ code, signal })))
    timer = setTimeout(() => { timedOut = true; child!.kill('SIGKILL') }, 5000)
    const exit = await closed
    const events = stdout.trim().split('\n').filter(Boolean).map(line => JSON.parse(line))
    expect(events.find(event => event.phase === 'copy-ready')).toEqual({ phase: 'copy-ready', fifo: kind === 'fifo' })
    expect(timedOut, `Delivery completion blocked; stderr=${stderr}`).toBe(false)
    expect(exit).toEqual({ code: 0, signal: null }); expect(stderr).toBe('')
    const complete = events.find(event => event.phase === 'complete')
    expect(complete).toMatchObject({ state: kind === 'fifo' ? 'partial' : 'organized', reportLinksScript: kind === 'normal', reportLinksResult: true, fifoPreserved: kind === 'fifo', sourceSha256: hash(source), resultSha256: hash(result) })
    if (kind === 'fifo') expect(complete.gaps.join('\n')).toMatch(/交付副本已不可用.*不是普通文件/)
    else expect(complete.gaps).toEqual([])
  } finally {
    clearTimeout(timer)
    if (child && child.exitCode === null && child.signalCode === null) { child.kill('SIGKILL'); await closed }
    rmSync(root, { recursive: true, force: true }); expect(existsSync(root)).toBe(false)
  }
})
