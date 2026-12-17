import { EditorState } from '@codemirror/state'
import { python } from '@codemirror/lang-python'
import { expect, it } from 'vitest'
import { SELECTION_CONTEXT_LENGTH, SelectionRewriteRequest } from '../../src/protocol/selection-rewrite.js'
import { 只读模式该拦 } from '../../src/protocol/operations.js'
import { rewriteCandidate, rewriteSourceCurrent, selectionRewriteSource } from '../../src/ui/editor-selection-rewrite-model.js'
import type { CodeDocument } from '../../src/ui/state/code-editor.js'

function fixture(text: string, selected: string) {
  const draft: CodeDocument = {
    id: 'file', scope: { key: 'session', owner: { sessionId: 'session' }, sessionId: 'session', kind: 'native', label: 'workspace' },
    language: 'python', text, version: 'v1', savedText: text, saving: false, running: false, outputOpen: false,
  }
  const logical = text.replace(/\r\n/g, '\n')
  const from = logical.indexOf(selected.replace(/\r\n/g, '\n'))
  const state = EditorState.create({ doc: text, selection: { anchor: from, head: from + selected.replace(/\r\n/g, '\n').length },
    extensions: [python(), EditorState.lineSeparator.of(text.includes('\r\n') ? '\r\n' : '\n')],
  })
  return { draft, state, source: selectionRewriteSource(state, draft) }
}

it('keeps bounded neighboring context and source definitions without sending the whole draft', () => {
  const text = 'total_area = 100\n# ' + '.'.repeat(5_000) + '\nproportion = total_area / 2\n'
  const { source } = fixture(text, 'proportion = total_area / 2')
  expect(source.context.clipped).toBe(true)
  expect(source.context.prefix).toHaveLength(SELECTION_CONTEXT_LENGTH)
  expect(source.context.related).toEqual(['total_area = 100'])
  expect(source.context.suffix).toBe('\n')
  expect(SelectionRewriteRequest.safeParse({ ...source.context, requestId: '50f84c28-1516-4027-9323-242933d3d1eb', instruction: '改为四等分' }).success).toBe(true)
  expect(只读模式该拦('suggestSelectionRewrite')).toBe(true)
  expect(只读模式该拦('selectionRewriteProgress')).toBe(true)
})

it('preserves CRLF and rejects a selection once its cursor, document or disk version changed', () => {
  const { source, state, draft } = fixture('# header\r\nvalue = 1\r\nprint(value)\r\n', 'value = 1\r\n')
  const result = rewriteCandidate('```python\nvalue = 42\n```', source)
  expect(result.replacement).toBe('value = 42\r\n')
  expect(result.review).toBe(false)
  expect(rewriteSourceCurrent(source, state, draft)).toBe(true)
  expect(rewriteSourceCurrent(source, state.update({ selection: { anchor: 0 } }).state, draft)).toBe(false)
  expect(rewriteSourceCurrent(source, state.update({ changes: { from: 0, insert: 'x' } }).state, draft)).toBe(false)
  expect(rewriteSourceCurrent(source, state, { ...draft, version: 'v2' })).toBe(false)
})

it('sends significant deletions or unexpected fencing to review', () => {
  const selected = Array.from({ length: 22 }, (_, index) => 'step_' + index + ' = ' + index).join('\n')
  const { source } = fixture('# header\n' + selected + '\n', selected)
  expect(rewriteCandidate('print(42)', source).review).toBe(true)
  const short = fixture('value = 1\n', 'value = 1').source
  expect(rewriteCandidate('```R\nvalue <- 42\n```', short).review).toBe(true)
  expect(() => rewriteCandidate(' ', short)).toThrow()
})
