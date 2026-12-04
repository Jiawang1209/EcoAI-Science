import { expect, it, vi } from 'vitest'
import { spawn, type ChildProcess } from 'node:child_process'
import { once } from 'node:events'
import { stopOwnedKernelWorkers } from './owned-kernel-workers.js'
vi.mock('node:child_process', async original => ({
  ...await original<typeof import('node:child_process')>(),
  spawnSync: () => { throw new Error('owned unavailable process inventory') },
}))

it('terminates its actual owned worker even when process inventory is unavailable', async () => {
  const child = spawn(process.execPath, ['-e', 'setInterval(()=>{},1000)'], { stdio: 'ignore' })
  const exited = once(child, 'exit')
  try {
    await once(child, 'spawn')
    const result = await stopOwnedKernelWorkers([child], [child.pid!], 'owned-root', [exited])
    expect(result.timedOut).toBe(false)
    expect(await exited).toEqual([null, 'SIGKILL'])
  } finally { if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL'); await exited }
})

it('bounds the drain when an owned process handle never reports exit', async () => {
  const child = { exitCode: null, signalCode: null, kill: vi.fn() } as unknown as ChildProcess
  const result = await stopOwnedKernelWorkers([child], [], 'owned-root', [new Promise(() => {})], 20)
  expect(child.kill).toHaveBeenCalledWith('SIGKILL')
  expect(result.timedOut).toBe(true)
})
