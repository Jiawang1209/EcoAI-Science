import { expect, it } from 'vitest'
import { executionsForScript, previousMatchingRun } from '../../src/ui/script-execution-history.js'
import type { Cell } from '../../src/protocol/notebook-cells.js'
import type { EditorExecution } from '../../src/ui/state/code-editor.js'

const run = (cellId: string, change: Partial<EditorExecution> = {}): EditorExecution =>
  ({ cellId, documentId: 'script', language: 'python', at: 1, elapsedMs: 33, snapshot: 'print(1)', code: 'print(1)', ...change })

const cell = (id: string, change: Partial<Cell> = {}): Cell =>
  ({ id, n: 1, who: 'you', language: 'python', languageKnown: true, code: 'print(1)', status: 'ok', outputs: [], ...change })

it('joins only manual, settled cells owned by the current script and known language', () => {
  const runs = [
    run('right'), run('missing'), run('other', { documentId: 'other' }), run('busy'), run('wrong-language'),
    run('orphan'), run('agent'), run('guess'),
  ]
  const cells = [
    cell('right'), cell('other'), cell('busy', { status: 'running' }), cell('wrong-language', { language: 'R' }),
    cell('orphan', { orphan: true }), cell('agent', { who: 'agent' }), cell('guess', { languageKnown: false }),
  ]
  expect(executionsForScript(runs, cells, 'script').map(row => row.cell.id)).toEqual(['right'])
})

it('finds the nearest matching completed execution and keeps whole scripts and selections separate', () => {
  const selection = { from: 10, line: 3 }
  const runs = [
    run('latest', { selection }), run('whole'), run('r', { language: 'R', selection }),
    run('different-offset', { selection: { ...selection, from: 11 } }),
    run('different-line', { selection: { ...selection, line: 4 } }),
    run('interrupted', { selection }), run('equal', { selection }), run('older', { selection }), run('whole-first'),
  ]
  const cells = runs.map(({ cellId, language }) => cell(cellId, {
    language,
    ...(cellId === 'interrupted' ? { interrupted: true } : {}),
    ...(cellId === 'equal' ? { code: 'print(2)', status: 'error' } : {}),
  }))
  const rows = executionsForScript(runs, cells, 'script')
  expect(previousMatchingRun(rows, 0)?.cell.id).toBe('equal')
  expect(previousMatchingRun(rows, 1)?.cell.id).toBe('whole-first')
  expect(previousMatchingRun(rows, 5)).toBeUndefined()
  expect(previousMatchingRun(rows, 6)?.cell.id).toBe('older')
})
