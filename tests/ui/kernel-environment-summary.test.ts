import { expect, it } from 'vitest'
import type { Cell } from '../../src/protocol/notebook-cells.js'
import { createKernelEnvironmentQuote, kernelEnvironmentSummary } from '../../src/ui/kernel-environment-summary.js'
import type { CodeDocument } from '../../src/ui/state/code-editor.js'
import { $selectionQuotes, addSelectionQuote, resetSelectionQuotes } from '../../src/ui/state/selection-quotes.js'

const source = 'prepare_inputs()\r\nsummary <- samples\r\nprint(summary)'
const execution: Cell = {
  id: 'r-run', n: 3, status: 'ok', who: 'you', language: 'R', languageKnown: true,
  code: 'summary <- samples\r\nprint(summary)', outputs: [],
}
const doc: CodeDocument = {
  id: 'draft', scope: { key: 'scope', sessionId: 'session', kind: 'native', owner: { sessionId: 'session' }, label: 'Local' },
  text: source, version: null, language: 'R', running: false, saving: false, outputOpen: true,
  lastRun: { snapshot: source, code: execution.code, language: 'R', selection: true, selectionFrom: 'prepare_inputs()\n'.length, cellId: execution.id },
}

it('ranks complete names and late columns ahead of unrelated metadata', () => {
  const rows = [
    ...Array.from({ length: 48 }, (_, i) => ({ name: 'df' + i, type: 'integer', preview: 'PRIVATE_VALUE' })),
    { name: 'df.target', type: 'data.frame', members: [...Array.from({ length: 90 }, (_, i) => 'col' + i), 'biomass_latest'] },
    { name: 'pandas', type: 'module' },
  ]
  const summary = kernelEnvironmentSummary(rows, 'R', '解释df.target的biomass_latest，而df1和df18不同', [execution], doc)
  expect(summary.variables[0]).toMatchObject({ name: 'df.target', columns: expect.arrayContaining(['biomass_latest']) })
  expect(summary.variables.slice(0, 3).map(row => row.name)).toEqual(['df.target', 'df1', 'df18'])
  expect(summary.variables).toHaveLength(24)
  expect(summary.omitted).toBe(25)
  expect(summary.variables.some(row => row.name === 'pandas')).toBe(false)
  expect(JSON.stringify(summary)).not.toContain('PRIVATE_VALUE')
  expect(summary.matchingRun).toEqual({ execution: 3, status: 'ok', plots: 0, scope: 'selection', firstLine: 2, lines: 2 })
})

it('retains the current environment separately from a changed or interrupted script execution', () => {
  const rows = [{ name: '<!-- marker -->', type: 'character' }]
  const changed = { ...doc, text: source + '\n# edit' }
  const quote = createKernelEnvironmentQuote('session', 'kernel', rows, 'R', '', [execution], changed)
  expect(quote.source).toMatchObject({ kind: 'environment', sessionId: 'session', kernelInstanceId: 'kernel', language: 'R' })
  expect(quote.text).not.toContain('matchingRun')
  expect(quote.text).not.toContain('<!-- marker -->')
  expect(kernelEnvironmentSummary(rows, 'R', '', [{ ...execution, interrupted: true }], doc).matchingRun).toBeUndefined()
})

it('keeps the metadata attachment within its originating conversation', () => {
  resetSelectionQuotes()
  const rows = [{ name: 'samples', type: 'data.frame', members: ['biomass'] }]
  const quote = createKernelEnvironmentQuote('session', 'kernel', rows, 'R', '', [execution], doc)
  expect(() => addSelectionQuote('other-session', quote)).toThrow()
  expect($selectionQuotes.get()['other-session']).toBeUndefined()
  addSelectionQuote('session', quote)
  expect($selectionQuotes.get().session).toEqual([quote])
  resetSelectionQuotes()
})
