import { expect, it } from 'vitest'
import { createExperiment, experimentDelta, metricValue } from '../../src/ui/code-experiment-records.js'
import type { CodeDocument, EditorExecution } from '../../src/ui/state/code-editor.js'
import type { Cell } from '../../src/protocol/notebook-cells.js'

const fields = { title: 'trial', parameters: '', dataset: 'samples-v2', split: 'holdout', metric: 'RMSE (m)', value: '1.2' }

it('subtracts finite decimal metrics only when dataset, split, metric and unit match', () => {
  expect(experimentDelta(fields, { ...fields, value: '1.05' })).toBe(0.15)
  expect(experimentDelta(fields, { ...fields, value: '1.2e0' })).toBe(0)
  for (const variant of [{ dataset: 'samples-v3' }, { split: '' }, { metric: 'RMSE (cm)' }, { value: '0x2' }, { value: '' }]) {
    expect(experimentDelta(fields, { ...fields, ...variant })).toBeUndefined()
  }
  expect(metricValue(' +.25e1 ')).toBe(2.5)
  expect(metricValue('Infinity')).toBeUndefined()
})

it('snapshots the selected execution instead of editing or replacing the current draft', () => {
  const doc: CodeDocument = {
    id: 'draft', scope: { owner: { sessionId: 'session' }, key: 'session', label: 'local' },
    path: '/workspace/test.py', text: 'new draft', version: null, language: 'python',
    saving: false, running: false, outputOpen: true,
  }
  const run: EditorExecution = {
    documentId: doc.id, cellId: 'cell', language: 'python', at: 100, elapsedMs: 2,
    snapshot: '# experiment\nprint(1)', code: 'print(1)', selection: { from: 13, line: 2 },
  }
  const cell: Cell = { n: 1, id: 'cell', who: 'you', languageKnown: true, language: 'python', status: 'ok', code: run.code, outputs: [] }
  const record = createExperiment(doc, fields, { run, cell })
  expect(record).toMatchObject({
    text: '# experiment\nprint(1)', path: doc.path,
    run: { id: cell.id, at: 100, code: 'print(1)', line: 2, summary: '', status: 'ok' },
  })
  expect(createExperiment(doc, fields)).toMatchObject({ text: 'new draft' })
  expect(doc.text).toBe('new draft')
})
