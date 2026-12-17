import { describe, expect, it } from 'vitest'
import { runtimeNameHints, runtimeNameQuery } from '../../src/ui/editor-runtime-name-hints.js'

const error = (ename: string, evalue: string, traceback: string[] = []) => ({ kind: 'error' as const, ename, evalue, traceback })

describe('runtime name hints', () => {
  it('uses only global names for Python and R missing-variable errors', () => {
    const python = runtimeNameQuery('python', 'print(measuer)', error('NameError', "name 'measuer' is not defined"))
    const r = runtimeNameQuery('R', 'print(measuer)', error('ERROR', "Error: object 'measuer' not found"))
    expect(python).toEqual({ kind: 'variable', name: 'measuer' })
    expect(r).toEqual(python)
    expect(runtimeNameHints(python!, [
      { name: 'table', type: 'DataFrame', members: ['measuerr'] },
      { name: 'measure', type: 'int' }, { name: 'measuer', type: 'int' }, { name: 'unrelated', type: 'int' },
    ])).toEqual(['measure'])
  })

  it('finds old and new pandas missing columns, including loc, on the referenced frame', () => {
    const name = 'soil_moistur'
    const versions = [
      ['frame["soil_moistur"]', "'soil_moistur'"],
      ['frame[["soil_moistur"]]', '"[\'soil_moistur\'] not in index"'],
      ['frame.loc[:, ["soil_moistur"]]', '"None of [Index([\'soil_moistur\'], dtype=\'str\')] are in the [columns]"'],
    ]
    for (const [source, message] of versions) {
      const query = runtimeNameQuery('python', source!, error('KeyError', message!))
      expect(query).toEqual({ kind: 'field', name, symbol: 'frame', attribute: false })
      expect(runtimeNameHints(query!, [
        { name: 'soil_moistury', type: 'int' },
        { name: 'other', type: 'DataFrame', members: ['soil_moisturp'] },
        { name: 'frame', type: 'DataFrame', members: ['soil_moisture', 'unknown'] },
      ])).toEqual(['soil_moisture'])
    }
  })

  it('supports dataframe attribute errors and leaves ambiguous receivers or keys without hints', () => {
    expect(runtimeNameQuery('python', 'df.soil_moistur', error('AttributeError', "'DataFrame' object has no attribute 'soil_moistur'")))
      .toEqual({ kind: 'field', name: 'soil_moistur', symbol: 'df', attribute: true })
    expect(runtimeNameQuery('python', 'one["typo"] + two["typo"]', error('KeyError', "'typo'"))).toBeUndefined()
    expect(runtimeNameQuery('python', 'df[["one", "two"]]', error('KeyError', '"None of [Index([\'one\', \'two\'], dtype=\'str\')] are in the [columns]"')))
      .toBeUndefined()
    expect(runtimeNameQuery('python', '# db["typo"]\nraise KeyError()', error('KeyError', "'typo'"))).toBeUndefined()
  })

  it('takes dplyr field candidates from direct and piped data frames and ignores multi-column messages', () => {
    const missing = 'Column \x60soil_moistur\x60 doesn’t exist.'
    for (const source of ['dplyr::select(frame, soil_moistur)', 'frame |> dplyr::select(soil_moistur)', 'frame %>% select(soil_moistur, site)']) {
      expect(runtimeNameQuery('R', source, error('ERROR', 'Can’t select columns that don’t exist.', [missing])))
        .toEqual({ kind: 'field', name: 'soil_moistur', symbol: 'frame', attribute: false })
    }
    expect(runtimeNameQuery('R', 'select(frame, soil_moistur)', error('ERROR', missing + '\nColumn \x60second\x60 does not exist')))
      .toBeUndefined()
  })

  it('deduplicates hints and allows up to three close labels', () => {
    const rows = ['MEASUER', 'measure', 'measure', 'measuerz', 'measurer', 'third'].map(name => ({ name, type: 'int' }))
    expect(runtimeNameHints({ kind: 'variable', name: 'measuer' }, rows)).toEqual(['MEASUER', 'measure', 'measuerz'])
  })
})
