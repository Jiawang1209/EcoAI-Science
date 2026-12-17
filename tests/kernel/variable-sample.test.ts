import { describe, expect, it } from 'vitest'
import { parseTableSample, tableExpression } from '../../src/kernel/variable-sample.js'
import { parseVariables } from '../../src/kernel/variables.js'
import { VariableSampleRequestSchema, VariableSampleSchema } from '../../src/protocol/variable-sample.js'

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

  it('retains the known model marker while rejecting unrecognized markers', () => {
    const rows = [
      { name: 'a', type: 'LinearRegression', previewKind: 'model' },
      { name: 'b', type: 'dict', previewKind: 'other' },
    ]
    const parsed = parseVariables(Buffer.from(JSON.stringify(rows)).toString('base64'))
    expect(parsed?.[0]).toHaveProperty('previewKind', 'model')
    expect(parsed?.[1]).not.toHaveProperty('previewKind')
  })

  it('accepts bounded, ordered feature extents and preserves missing features', () => {
    const valid = { ...sample, spatial: { kind: 'extent', crs: 'EPSG:4326', boxes: [[-2, 1, 6, 4], null] } }
    expect(parseTableSample('python', Buffer.from(JSON.stringify(valid)).toString('base64'))).toEqual(valid)
    expect(VariableSampleSchema.safeParse({ ...valid, spatial: { ...valid.spatial, boxes: [[1, 0, 0, 1]] } }).success).toBe(false)
    expect(VariableSampleSchema.safeParse({ ...valid, spatial: { ...valid.spatial, boxes: [[0, 0, Infinity, 1]] } }).success).toBe(false)
    expect(VariableSampleSchema.safeParse({ ...valid, spatial: { ...valid.spatial, boxes: Array(3).fill(null) } }).success).toBe(false)
  })

  it('limits first-band samples and leaves old callers free of spatial metadata', () => {
    const raster = { ...sample, total: 100, spatial: { kind: 'raster', crs: '' }, rows: Array(32).fill(['7']) }
    expect(VariableSampleSchema.safeParse(raster).success).toBe(true)
    expect(VariableSampleSchema.safeParse({ ...raster, rows: Array(33).fill(['7']) }).success).toBe(false)
    const request = { sessionId: 's', name: 'data', rowOffset: 0, columnOffset: 0 }
    expect(VariableSampleRequestSchema.safeParse({ ...request, includeSpatial: true }).success).toBe(true)
    expect(VariableSampleRequestSchema.safeParse({ ...request, includeSpatial: 'true' }).success).toBe(false)
    expect(tableExpression('python', request)).not.toContain('geometry.iloc')
    expect(tableExpression('R', request)).not.toContain('terra::extract')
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
