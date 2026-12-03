import { expect, it, vi } from 'vitest'
import { EventEmitter, once } from 'node:events'
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { transformSync } from 'esbuild'
import { guardStandardPipes } from '../../src/electron/standard-pipes.js'

const broken = () => Object.assign(new Error('owned closed pipe'), { code: 'EPIPE' })
it('reports each standard stream once without re-entering broken logging', () => {
  const stdout = new EventEmitter(), stderr = new EventEmitter(), closed = vi.fn()
  const remove = guardStandardPipes(stdout, stderr, closed)
  try {
    for (let i = 0; i < 3; i++) { stdout.emit('error', broken()); stderr.emit('error', broken()) }
    expect(closed.mock.calls).toEqual([['stdout'], ['stderr']])
  } finally { remove() }
})

it.each(['EIO', 'ECONNRESET', undefined])('preserves the original error policy and identity for %s', code => {
  const stdout = new EventEmitter(), stderr = new EventEmitter(), closed = vi.fn()
  const remove = guardStandardPipes(stdout, stderr, closed)
  const cause = Object.assign(new Error('owned non-pipe failure'), { code })
  try {
    for (const stream of [stdout, stderr]) {
      let caught: unknown
      try { stream.emit('error', cause) } catch (error) { caught = error }
      expect(caught).toBe(cause)
    }
    expect(closed).not.toHaveBeenCalled()
  } finally { remove() }
})

it('removes only its own listeners and can be removed repeatedly', () => {
  const stdout = new EventEmitter(), stderr = new EventEmitter(), previous = vi.fn()
  stdout.on('error', previous); stderr.on('error', previous)
  const closed = vi.fn(), remove = guardStandardPipes(stdout, stderr, closed)
  expect(stdout.listenerCount('error')).toBe(2)
  remove(); remove()
  expect(stdout.listeners('error')).toEqual([previous])
  expect(stderr.listeners('error')).toEqual([previous])
  stdout.emit('error', broken()); stderr.emit('error', broken())
  expect(previous).toHaveBeenCalledTimes(2); expect(closed).not.toHaveBeenCalled()
})

it.each([false, true])('uses real closed OS pipes and preserves child liveness only with the guard (guarded=%s)', async guarded => {
  // Compile the exact helper source for a standalone real Node child; no Electron or app data.
  const helper = transformSync(readFileSync(new URL('../../src/electron/standard-pipes.ts', import.meta.url), 'utf8'), { loader: 'ts', format: 'cjs' }).code
  const program = helper + `
    process.on('uncaughtExceptionMonitor', error => process.send({kind:'fatal',code:error.code}));
    if (${guarded}) module.exports.guardStandardPipes(process.stdout, process.stderr, stream => process.send({kind:'closed',stream}));
    process.on('message', message => {
      if(message==='write') {
        process.stdout.write('owned stdout probe'); process.stderr.write('owned stderr probe');
        setImmediate(()=>process.send({kind:'alive'}));
      }
      if(message==='exit') process.exit(0);
    });
    process.send({kind:'ready'});
  `
  const child = spawn(process.execPath, ['-e', program], { stdio: ['ignore', 'pipe', 'pipe', 'ipc'], env: {} })
  const messages: { kind: string; stream?: string; code?: string }[] = []
  child.on('message', message => messages.push(message as typeof messages[number]))
  const exited = once(child, 'exit')
  try {
    await vi.waitFor(() => expect(messages.some(message => message.kind === 'ready')).toBe(true))
    const closed = [once(child.stdout!, 'close'), once(child.stderr!, 'close')]
    child.stdout!.destroy(); child.stderr!.destroy(); await Promise.all(closed)
    child.send('write')
    if (!guarded) {
      expect(await exited).toEqual([1, null])
      expect(messages).toContainEqual({ kind: 'fatal', code: 'EPIPE' })
      expect(messages.filter(message => message.kind === 'closed')).toEqual([])
      return
    }
    await vi.waitFor(() => expect(messages.filter(message => message.kind === 'closed').map(message => message.stream).sort()).toEqual(['stderr', 'stdout']))
    await vi.waitFor(() => expect(messages.some(message => message.kind === 'alive')).toBe(true))
    expect(messages.filter(message => message.kind === 'fatal')).toEqual([])
    expect(child.exitCode).toBeNull(); child.send('exit')
    expect(await exited).toEqual([0, null])
  } finally {
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL')
    await exited
  }
})
