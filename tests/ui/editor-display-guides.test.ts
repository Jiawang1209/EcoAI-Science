import { expect, it } from 'vitest'
import { changedCodeLines } from '../../src/ui/editor-display-guides.js'

it('marks the lines near edits instead of marking the whole suffix after an inserted line', () => {
  const before = 'def sample():\n    alpha = 1\n    beta = 2\n    return alpha + beta'
  expect([...changedCodeLines(before, before.replace('    beta', '    # trial\n    beta'))]).toEqual([3])
  expect([...changedCodeLines(before, before.replace('alpha = 1', 'alpha = 3'))]).toEqual([2])
  expect([...changedCodeLines(before, before.replace('    beta = 2\n', ''))]).toEqual([3])
  expect(changedCodeLines(undefined, before).size).toBe(0)
  expect(changedCodeLines(before, before).size).toBe(0)
})
