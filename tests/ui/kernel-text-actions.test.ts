import { expect, it } from 'vitest'
import type { Cell } from '../../src/protocol/notebook-cells.js'
import { kernelOutputText } from '../../src/ui/kernel-text-actions.js'

type Output = Cell['outputs'][number]['output']
const result = (output: Output): Cell['outputs'][number] => ({
  id: 'out', type: 'kernelOutput', kernelInstanceId: 'kernel', kernelRevision: 1, output,
})

it('extracts visible output text without ANSI while preserving whitespace and newlines', () => {
  expect(kernelOutputText(result({ kind: 'stream', stream: 'stdout', text: '\x1b[32mForest\x1b[0m, -2\n  Meadow, 3\n' })))
    .toBe('Forest, -2\n  Meadow, 3\n')
  expect(kernelOutputText(result({ kind: 'result', mediaType: 'text/tab-separated-values', data: 'x\ty\n1\t2', bytes: 7, alsoAvailable: [] })))
    .toBe('x\ty\n1\t2')
})

it('leaves diagnostic streams and unavailable text outputs out of the output menu', () => {
  expect(kernelOutputText(result({ kind: 'stream', stream: 'stderr', text: 'warning' }))).toBeUndefined()
  expect(kernelOutputText(result({ kind: 'display', mediaType: 'text/plain', data: 'hello', bytes: 5, tooLarge: true, alsoAvailable: [] })))
    .toBeUndefined()
  expect(kernelOutputText(result({ kind: 'stream', stream: 'stdout', text: '  \n' }))).toBeUndefined()
})
