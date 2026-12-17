import { expect, it, vi } from 'vitest'
import { applyProjectBlocks, projectRevisions } from '../../src/ui/editor-project-rewrite-model.js'
import { createCodeEditorStore, type EditorScope } from '../../src/ui/state/code-editor.js'
import { ProjectRewriteRequest } from '../../src/protocol/project-rewrite.js'
import { 只读模式该拦 } from '../../src/protocol/operations.js'

const scope: EditorScope = { key: 'project', owner: { sessionId: 'project' }, sessionId: 'project', kind: 'native', label: '本机' }

function drafts() {
  const save = vi.fn()
  const run = vi.fn()
  const store = createCodeEditorStore({ read: vi.fn(), save, run })
  const first = store.openSource(scope, 'left', 'left_start = 1\r\n# context\r\n# original final\r\n', 'python')
  const second = store.openSource(scope, 'right', 'right_start <- 2\n', 'R')
  return { store, first, second, sources: [store.$documents.get()[first]!, store.$documents.get()[second]!], save, run }
}

it('uses numeric file identities, rejects unknown and duplicate replies, and adopts exact CRLF hunks', () => {
  const { sources } = drafts()
  const labels = ['survey.py', 'statistics.R']
  const left = { id: 0, text: 'left_start = 42\n# context\n# revised final\n' }
  const right = { id: 1, text: 'right_start <- 42\n' }
  const files = projectRevisions(JSON.stringify([right, left]), sources, labels)
  expect(files.map(file => file.label)).toEqual(['statistics.R', 'survey.py'])
  const candidate = files[1]!
  expect(candidate.blocks).toHaveLength(2)
  expect(applyProjectBlocks(candidate, [candidate.blocks[1]!])).toBe('left_start = 42\r\n# context\r\n# original final\r\n')
  expect(applyProjectBlocks(candidate, candidate.blocks)).toBe(sources[0]!.text)
  expect(() => projectRevisions(JSON.stringify([left, left]), sources, labels)).toThrow()
  expect(() => projectRevisions(JSON.stringify([left, { id: 2, text: 'unknown' }]), sources, labels)).toThrow()
  expect(() => projectRevisions(JSON.stringify([{ ...right, path: 'unrequested.R' }]), sources, labels)).toThrow()
})

it('rejects a stale or out of scope selection before committing any draft', () => {
  const { store, first, second, sources, save, run } = drafts()
  const changes = [{ id: first, before: sources[0]!.text, after: 'left_start = 42\r\n' },
    { id: second, before: sources[1]!.text, after: 'right_start <- 42\n' }]
  store.edit(second, 'manual <- 8\n')
  expect(() => store.applyProjectRewrite(scope.key, sources, changes)).toThrow()
  expect(store.$documents.get()[first]?.text).toBe(sources[0]!.text)
  expect(store.$documents.get()[second]?.text).toBe('manual <- 8\n')
  store.edit(second, sources[1]!.text)
  expect(() => store.applyProjectRewrite('another-session', sources, changes)).toThrow()
  const subscription = vi.fn()
  const stop = store.$documents.listen(subscription)
  store.applyProjectRewrite(scope.key, sources, changes)
  stop()
  expect(subscription).toHaveBeenCalledOnce()
  expect(store.$documents.get()[first]?.text).toBe(changes[0]!.after)
  expect(store.$documents.get()[second]?.text).toBe(changes[1]!.after)
  expect(save).not.toHaveBeenCalled()
  expect(run).not.toHaveBeenCalled()
})

it('requires consecutive request ids and gates provider calls in read-only mode', () => {
  const request = {
    sessionId: scope.sessionId, requestId: '50f84c28-1516-4027-9323-242933d3d1eb', instruction: '保留现有功能',
    files: [{ id: 0, name: 'test.py', language: 'python', text: 'value = 1' }],
  }
  expect(ProjectRewriteRequest.safeParse(request).success).toBe(true)
  expect(ProjectRewriteRequest.safeParse({ ...request, files: [...request.files, ...request.files] }).success).toBe(false)
  expect(只读模式该拦('suggestProjectRewrite')).toBe(true)
  expect(只读模式该拦('projectRewriteProgress')).toBe(true)
})
