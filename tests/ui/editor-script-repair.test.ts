import { describe, expect, it } from 'vitest'
import { isRepairableScript } from '../../src/ui/editor-script-repair.js'

describe('automatic script repair grammar', () => {
  it('accepts simple arithmetic, assignment and print in a short fragment', () => {
    expect(isRepairableScript('value = 40 + 2\r\nprint(value)\r\n', 'python')).toBe(true)
    expect(isRepairableScript('value <- 40 + 2\nprint(value)', 'R')).toBe(true)
    expect(isRepairableScript('value <- 40 + 2', 'python')).toBe(false)
    expect(isRepairableScript('print = 42\nprint(1)', 'python')).toBe(false)
  })
  it.each([
    'print(abs(-42))', 'print("hello")', 'import math', 'table.column', 'x = list(1)',
    'print(x); print(42)', 'print(x ** 10)', 'print(x // 2)', '# comment\nprint(1)', 'repeat\nx <- 1',
    Array(13).fill('print(1)').join('\n'),
  ])('requires manual execution for %s', code => {
    expect(isRepairableScript(code, 'python')).toBe(false)
    expect(isRepairableScript(code, 'R')).toBe(false)
  })
})
