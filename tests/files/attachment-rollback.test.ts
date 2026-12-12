import { afterEach, describe, expect, it, vi } from 'vitest'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync, rmSync, renameSync, symlinkSync, lstatSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { 存附件, 附件根名, 会话目录名 } from '../../src/files/attachments.js'

vi.mock('node:fs', async original => { const actual = await original<typeof import('node:fs')>(); return { ...actual, writeFileSync: vi.fn(actual.writeFileSync) } })
vi.mock('node:crypto', async original => { const actual = await original<typeof import('node:crypto')>(); return { ...actual, randomUUID: vi.fn(actual.randomUUID) } })
const roots: string[] = []
const workspace = () => { const path = mkdtempSync(join(tmpdir(), 'attachment-rollback-')); roots.push(path); return path }
const file = { 名: 'a.txt', 字节: new TextEncoder().encode('our bytes') }
afterEach(() => { vi.useRealTimers(); vi.clearAllMocks(); for (const path of roots.splice(0)) rmSync(path, { recursive: true, force: true }) })

describe('attachment rollback ownership', () => {
  it.each(['batch-directory', 'batch-symlink', 'parent-directory', 'parent-symlink'])('preserves a replacement %s when a write fails', mode => {
    const ws = workspace(), foreign = join(ws, 'foreign')
    mkdirSync(foreign)
    let batch = '', protectedFile = ''
    vi.mocked(writeFileSync).mockImplementationOnce(path => {
      batch = dirname(String(path))
      if (mode.startsWith('batch-')) {
        renameSync(batch, batch + '-owned')
        if (mode === 'batch-symlink') symlinkSync(foreign, batch, 'dir')
        else mkdirSync(batch)
      } else {
        const parent = dirname(batch)
        renameSync(parent, parent + '-owned')
        if (mode === 'parent-symlink') symlinkSync(foreign, parent, 'dir')
        else mkdirSync(parent)
        // Keep the original batch inode under a different parent to test both identities.
        renameSync(join(parent + '-owned', basename(batch)), batch)
      }
      protectedFile = join(batch, 'foreign.txt')
      writeFileSync(protectedFile, 'keep replacement bytes')
      throw Object.assign(new Error('injected attachment write failure'), { code: 'EIO' })
    })
    expect(() => 存附件(ws, 's', [file])).toThrow('injected attachment write failure')
    expect(existsSync(protectedFile)).toBe(true)
    expect(readFileSync(protectedFile, 'utf8')).toBe('keep replacement bytes')
    if (mode === 'batch-symlink') expect(lstatSync(batch).isSymbolicLink()).toBe(true)
  })

  it('removes its own unchanged incomplete batch after an actual write failure', () => {
    const ws = workspace()
    vi.mocked(writeFileSync).mockImplementationOnce(() => { throw new Error('write failed') })
    expect(() => 存附件(ws, 's', [file])).toThrow('write failed')
    expect(readdirSync(join(ws, 附件根名, 会话目录名('s')))).toEqual([])
  })

  it('never adopts or deletes an existing batch even when the generated name collides', () => {
    const ws = workspace(), id = '12345678-1234-4234-8234-123456789abc'
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-12T00:00:00Z'))
    vi.mocked(randomUUID).mockReturnValueOnce(id).mockReturnValueOnce(id)
    const first = 存附件(ws, 's', [file])
    expect(() => 存附件(ws, 's', [{ ...file, 字节: new TextEncoder().encode('second') }])).toThrow()
    expect(existsSync(first.批次目录)).toBe(true)
    expect(readFileSync(join(ws, first.相对路径们[0]!), 'utf8')).toBe('our bytes')
  })
})
