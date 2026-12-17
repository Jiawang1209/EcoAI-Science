import { expect, it } from 'vitest'
import type { Cell } from '../../src/protocol/notebook-cells.js'
import { OPERATIONS } from '../../src/protocol/operations.js'
import { canPackExecution, packExecution } from '../../src/ui/execution-reproduction-pack.js'

const recorded: Cell = {
  id: 'cell-1', n: 1, language: 'R', languageKnown: true, who: 'you', code: 'print(2)', status: 'ok',
  outputs: [{ type: 'kernelOutput', id: 'out', kernelInstanceId: 'r', kernelRevision: 2, language: 'R', output: { kind: 'stream', stream: 'stdout', text: '2' } }],
}

it('offers a package only for a completed, attributable execution', () => {
  expect(canPackExecution(recorded)).toBe(true)
  expect(canPackExecution({ ...recorded, status: 'error' })).toBe(true)
  expect(canPackExecution({ ...recorded, status: 'running' })).toBe(false)
  expect(canPackExecution({ ...recorded, interrupted: true })).toBe(false)
  expect(canPackExecution({ ...recorded, orphan: true })).toBe(false)
  expect(canPackExecution({ ...recorded, code: '# inspect_data' })).toBe(false)
  expect(canPackExecution({ ...recorded, outputs: [...recorded.outputs, { ...recorded.outputs[0]!, kernelInstanceId: 'other' }] })).toBe(false)
})

it('rejects duplicate normalized and nonportable input names before reading inputs', async () => {
  await expect(packExecution(recorded, [new File(['a'], 'é.csv'), new File(['b'], 'e\u0301.csv')])).rejects.toThrow('输入文件名')
  await expect(packExecution(recorded, [new File(['a'], 'CON.csv')])).rejects.toThrow('输入文件名')
  await expect(packExecution(recorded, [new File(['a'], 'sample.csv\nunsafe')])).rejects.toThrow('输入文件名')
})

it('uses either the existing session environment request or an exact kernel reference', () => {
  const request = OPERATIONS.getEnvironment.request
  expect(request.parse({ sessionId: 's' })).toEqual({ sessionId: 's' })
  expect(request.safeParse({ sessionId: 's', kernel: { language: 'R', instanceId: 'r' } }).success).toBe(true)
  expect(request.safeParse({ sessionId: 's', kernel: { language: 'R' } }).success).toBe(false)
})
