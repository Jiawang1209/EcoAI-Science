import { expect, it } from 'vitest'
import type { Cell } from '../../src/protocol/notebook-cells.js'
import type { EditorExecution } from '../../src/ui/state/code-editor.js'
import { archiveTableExtension } from '../../src/ui/execution-reproduction-pack.js'
import { checkedArchivePaths } from '../../src/ui/research-archive-writer.js'
import { matchingArchiveExecutions } from '../../src/ui/script-research-archive.js'

const doc = { id: 'draft', language: 'R', text: 'print(1)\nplot(1)' }
const run = (cellId: string, changes: Partial<EditorExecution> = {}): EditorExecution => ({
  cellId, documentId: doc.id, language: 'R', at: 10, elapsedMs: 9, snapshot: doc.text, code: doc.text, ...changes,
})
const cell = (id: string, changes: Partial<Cell> = {}): Cell => ({
  id, n: 1, language: 'R', languageKnown: true, status: 'ok', who: 'you', code: doc.text, outputs: [], ...changes,
})

it('matches the current draft, verifies the recorded fragment and keeps outputless executions', () => {
  const selection = { from: 9, line: 2 }
  const history = [
    run('selection', { selection, code: 'plot(1)' }),
    run('different-doc', { documentId: 'other' }),
    run('old-snapshot', { snapshot: 'print(2)\nplot(1)' }),
    run('stale-cell'),
    run('interrupted'),
    run('wrong-user'),
    run('matched'),
  ]
  const cells = [
    cell('matched'),
    cell('selection', { code: 'plot(1)' }),
    cell('different-doc'),
    cell('old-snapshot'),
    cell('stale-cell', { code: 'print(2)' }),
    cell('interrupted', { interrupted: true }),
    cell('wrong-user', { who: 'agent' }),
  ]
  expect(matchingArchiveExecutions(doc, history, cells).map(row => row.cell.id)).toEqual(['matched', 'selection'])
})

it('accepts portable relative paths and rejects reserved names, traversal and normalized collisions', () => {
  expect(checkedArchivePaths(['data/raw/plots.csv', 'doc/field notes.txt'], ['runs'])).toEqual(['data/raw/plots.csv', 'doc/field notes.txt'])
  for (const paths of [
    ['/unsafe'], ['../source.csv'], ['data//file.csv'], ['runs/file'], ['ENVIRONMENT/file'],
    ['résumé.csv', 're\u0301sume\u0301.csv'], ['data', 'DATA/file'], ['data/file', 'DATA'],
    ['folder/COM¹.csv'], ['folder/file\n.csv'],
  ]) {
    expect(() => checkedArchivePaths(paths, ['runs', 'environment'])).toThrow()
  }
})

it('accepts rectangular tables while retaining malformed and formula-like output as text', () => {
  expect(archiveTableExtension('label,value\n"Wood, north",-1.2e-4\n')).toBe('csv')
  expect(archiveTableExtension('label\tvalue\nwood\t+3\n')).toBe('tsv')
  for (const output of ['label,value\nwood', 'label,value\nwood,"bad', 'label,value\nwood," =1+2"',
    'label,value\nwood," +1-2"', 'label,value\nwood,＝2+3', 'label,value\nwood,alpha;=1+1', 'sample,\u0000\nwood,2']) {
    expect(archiveTableExtension(output)).toBeUndefined()
  }
})
