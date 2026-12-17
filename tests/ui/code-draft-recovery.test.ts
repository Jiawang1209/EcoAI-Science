import { afterEach, expect, it, vi } from 'vitest'
import { atom } from 'nanostores'
import type { CodeDocument } from '../../src/ui/state/code-editor.js'

type TestCopy = { key: string; scope: string; writer?: string; at: number; text?: string; chunks?: string[] }

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.resetModules()
})

async function setup() {
  vi.useFakeTimers()
  const tick = (callback: () => void) => { void Promise.resolve().then(callback) }
  const records = new Map<string, TestCopy>()
  const drafts = {
    put: vi.fn((row: TestCopy) => records.set(row.key, row)),
    delete: vi.fn((key: string) => records.delete(key)),
    index: () => ({
      openCursor: () => ({ result: null }),
      getAll: (scope: string) => {
        const read = { result: [...records.values()].filter(row => row.scope === scope), onsuccess: () => {} }
        tick(() => read.onsuccess())
        return read
      },
    }),
  }
  const db = {
    transaction: () => {
      const tx = { objectStore: () => drafts, oncomplete: () => {} }
      tick(() => tx.oncomplete())
      return tx
    },
  }
  const open = vi.fn(() => {
    const request = { result: db, onsuccess: () => {}, onerror: () => {} }
    tick(() => request.onsuccess())
    return request
  })
  vi.stubGlobal('indexedDB', { open })
  vi.stubGlobal('IDBKeyRange', { upperBound: () => 0 })
  const recovery = await import('../../src/ui/code-draft-recovery.js')
  const doc: CodeDocument = {
    id: 'file-a', scope: { key: 'session-a', sessionId: 'a', kind: 'native', label: 'A', owner: { sessionId: 'a' } },
    path: 'field.py', language: 'python', text: 'saved', savedText: 'saved', version: 'v1',
    saving: false, running: false, outputOpen: false,
  }
  const $documents = atom<Readonly<Record<string, CodeDocument>>>({ [doc.id]: doc })
  const report = vi.fn()
  const stop = recovery.watchDraftRecovery({ $documents }, report)
  const update = (change: Partial<CodeDocument>) => $documents.set({ [doc.id]: { ...doc, ...change } })
  const edit = async (text: string, change?: Partial<CodeDocument>) => {
    update({ text, ...change })
    await vi.advanceTimersByTimeAsync(550)
  }
  return { ...recovery, doc, drafts, records, report, stop, update, edit, open }
}

it('keeps the last usable copy if a draft grows past the limit and removes it when saved', async () => {
  const { drafts, records, report, stop, edit } = await setup()
  await edit('first')
  expect([...records.values()][0]?.text).toBe('first')
  await edit('x'.repeat(4 * 1024 * 1024 + 1))
  await edit('y'.repeat(4 * 1024 * 1024 + 1))
  expect(report).toHaveBeenCalledOnce()
  expect([...records.values()][0]?.text).toBe('first')
  const large = 'x'.repeat(1024 * 1024 - 1) + '🌲\r\n'
  await edit(large)
  expect([...records.values()][0]?.chunks?.join('')).toBe(large)
  expect(drafts.put).toHaveBeenCalledTimes(2)
  await edit(large, { savedText: large })
  expect(records.size).toBe(0)
  stop?.()
})

it('scopes prior copies, removes only the selected copy and omits expired or live-window drafts', async () => {
  const { records, edit, recoverableDrafts, removeRecoveredDraft, stop } = await setup()
  await edit('from the current window')
  const old = { writer: 'other', scope: 'session-a', language: 'R', name: 'field.R', at: Date.now() }
  records.set('wanted', { ...old, key: 'wanted', chunks: ['data', '🌲'] })
  records.set('separate', { ...old, key: 'separate', scope: 'session-b', text: 'separate project' })
  records.set('expired', { ...old, key: 'expired', at: Date.now() - 8 * 86_400_000, text: 'expired' })
  expect(await recoverableDrafts('session-a')).toEqual([expect.objectContaining({ key: 'wanted', text: 'data🌲' })])
  await removeRecoveredDraft('wanted')
  expect(await recoverableDrafts('session-a')).toEqual([])
  expect(await recoverableDrafts('session-b')).toHaveLength(1)
  stop?.()
})

it('stays out of remote editors and flushes a pending local edit on pagehide', async () => {
  const { doc, drafts, open, stop, update, edit } = await setup()
  await edit('remote draft', { scope: { ...doc.scope, owner: { connectionId: 'remote' } } })
  expect(open).not.toHaveBeenCalled()
  update({ text: 'local edit before close' })
  window.dispatchEvent(new Event('pagehide'))
  await vi.advanceTimersByTimeAsync(0)
  expect(drafts.put).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ text: 'local edit before close' }))
  stop?.()
})
