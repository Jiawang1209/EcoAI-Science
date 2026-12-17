import { randomUUID } from 'node:crypto'
import { mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { createCodeDebugSessions } from '../../src/files/code-debug.js'
import { readLocalCodeDocument } from '../../src/files/code-document.js'
import { CodeDebugInput } from '../../src/protocol/code-debug.js'
import { 只读模式该拦 } from '../../src/protocol/operations.js'

const start = { action: 'start' as const, sessionId: 'editor', ticket: randomUUID(), path: 'script.py', version: '0'.repeat(64), breakpoints: [2] }

it('requires a saved script version and an owned debug session for control', () => {
  expect(CodeDebugInput.safeParse(start).success).toBe(true)
  expect(CodeDebugInput.safeParse({ ...start, version: null }).success).toBe(false)
  expect(CodeDebugInput.safeParse({ ...start, breakpoints: [0] }).success).toBe(false)
  expect(CodeDebugInput.safeParse({ ...start, executable: 'other-interpreter' }).success).toBe(false)
  expect(CodeDebugInput.safeParse({ action: 'continue', sessionId: 'editor' }).success).toBe(false)
  expect(只读模式该拦('debugCode')).toBe(true)
})

it('rejects stale, external, and concurrent script starts before spawning', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ecoai-code-debug-'))
  const root = join(dir, 'workspace')
  const outside = join(dir, 'outside.py')
  const debug = createCodeDebugSessions()
  try {
    await mkdir(root)
    await writeFile(join(root, start.path), 'print(1)')
    await writeFile(outside, 'print(2)')
    const executable = join(dir, 'unavailable-interpreter')
    const { version } = await readLocalCodeDocument(root, start.path)
    await writeFile(join(root, start.path), 'print(3)')
    const stale = debug.start({ ...start, version }, root, executable)
    const correct = expect(stale).rejects.toMatchObject({ reason: 'changed' })
    await expect(debug.start({ ...start, ticket: randomUUID() }, root, executable)).rejects.toMatchObject({ reason: 'busy' })
    await expect(debug.control({ action: 'stop', sessionId: start.sessionId, ticket: randomUUID() })).rejects.toMatchObject({ reason: 'missing' })
    await correct
    await expect(debug.start({ ...start, path: outside }, root, executable)).rejects.toMatchObject({ reason: 'outside' })
    await expect(debug.start({ ...start, path: '../outside.py' }, root, executable)).rejects.toMatchObject({ reason: 'outside' })
    if (process.platform !== 'win32') {
      await symlink(outside, join(root, 'outside.py'))
      await expect(debug.start({ ...start, path: 'outside.py' }, root, executable)).rejects.toMatchObject({ reason: 'outside' })
    }
    expect(debug.busy).toBe(false)
  } finally {
    await debug.close()
    await rm(dir, { recursive: true, force: true })
  }
})
