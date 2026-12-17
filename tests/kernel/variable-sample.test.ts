import { describe, expect, it } from 'vitest'
import { parseTableSample, tableExpression } from '../../src/kernel/variable-sample.js'
import { VariableSampleRequestSchema } from '../../src/protocol/variable-sample.js'

const sample = { total: 2, width: 1, columns: ['水分'], types: ['character'], rows: [['第一行'], [null]] }

describe('kernel table samples', () => {
  it('decodes the Python and R probe output, including a Unicode label and missing value', () => {
    const json = Buffer.from(JSON.stringify(sample))
    expect(parseTableSample('python', "'" + json.toString('base64') + "'")).toEqual(sample)
    expect(parseTableSample('R', '[1] "' + json.toString('hex') + '"')).toEqual(sample)
  })

  it('rejects absent tables and malformed or over-wide rows', () => {
    for (const value of [null, { ...sample, rows: [['1', '2']] }, { ...sample, columns: Array(21).fill('x') }]) {
      expect(parseTableSample('python', Buffer.from(JSON.stringify(value)).toString('base64'))).toBeUndefined()
    }
    expect(parseTableSample('R', '[1] ""')).toBeUndefined()
  })

  it('keeps names as data in both kernels and bounds window coordinates', () => {
    const name = '"quoted" 样点\nname'
    const request = { name, rowOffset: 200, columnOffset: 20 }
    for (const language of ['python', 'R'] as const) {
      expect(tableExpression(language, request)).not.toContain(name)
      expect(() => tableExpression(language, { ...request, rowOffset: -1 })).toThrow(RangeError)
    }
    expect(VariableSampleRequestSchema.safeParse({ sessionId: 's', ...request }).success).toBe(true)
    expect(VariableSampleRequestSchema.safeParse({ sessionId: 's', ...request, columnOffset: 0.25 }).success).toBe(false)
    expect(VariableSampleRequestSchema.safeParse({ sessionId: 's', ...request, name: '\0' }).success).toBe(false)
  })
})
