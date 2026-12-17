import { describe, expect, it } from 'vitest'
import type { Cell } from '../../src/protocol/notebook-cells.js'
import { scriptRuntimeIssue } from '../../src/ui/editor-runtime-diagnostic.js'
import type { CodeDocument } from '../../src/ui/state/code-editor.js'

function failed(language: 'python' | 'R', snapshot: string, traceback: string[], options?: { code: string; from: number }) {
  const error = { kind: 'error' as const, ename: 'Error', evalue: 'failed', traceback }
  const code = options?.code ?? snapshot
  const document: CodeDocument = {
    id: 'draft', scope: { key: 'session', label: 'Session', owner: {} }, version: null,
    language, text: snapshot, saving: false, running: false, outputOpen: true,
    lastRun: {
      snapshot, code, language, cellId: 'failed', selection: Boolean(options),
      ...(options ? { selectionFrom: options.from } : {}),
    },
  }
  const cell: Cell = {
    n: 1, id: 'failed', who: 'you', status: 'error', languageKnown: true, language, code,
    outputs: [{ type: 'kernelOutput', id: 'out', kernelInstanceId: 'kernel', kernelRevision: 1, language, output: error }],
  }
  return { document, cell, error }
}

describe('script runtime diagnostics', () => {
  it('maps the deepest frame in the current Python execution to the CRLF draft selection', () => {
    const prefix = '# header\r\n# section\r\n'
    const code = 'def example():\r\n    missing()\r\nexample()'
    const { document, cell, error } = failed('python', prefix + code, [
      '\u001b[32mCell In[6], line 3\u001b[0m', 'Cell In[6], line 2', 'Cell In[2], line 1',
    ], { code, from: prefix.replace(/\r\n/g, '\n').length })
    expect(scriptRuntimeIssue(document, cell)).toEqual({ error, line: 4 })
    expect(scriptRuntimeIssue({ ...document, text: document.text + '\n' }, cell)).toBeUndefined()
    expect(scriptRuntimeIssue(document, { ...cell, id: 'different' })).toBeUndefined()
  })

  it('checks older Python arrow locations against the executed source', () => {
    const { document, cell, error } = failed('python', 'print(1)\nmissing()', [
      '----> 1 unrelated()', '----> 2 missing()',
    ])
    expect(scriptRuntimeIssue(document, cell)).toEqual({ error, line: 2 })
    error.traceback.pop()
    expect(scriptRuntimeIssue(document, cell)).toEqual({ error })
  })

  it('counts leading lines removed before the code reaches the kernel', () => {
    const { document, cell } = failed('python', '\n\n  first = 21\nmissing()', ['Cell In[1], line 2'])
    expect(scriptRuntimeIssue(document, cell)?.line).toBe(4)
  })

  it('uses R parser locations and maps unique calls but leaves ambiguous calls unmarked', () => {
    const { document, cell, error } = failed('R', 'first <- 21\nprint(missing)\nprint(first)', [
      'Error in print(missing): object \'missing\' not found',
    ])
    expect(scriptRuntimeIssue(document, cell)).toEqual({ error, line: 2 })
    error.traceback[0] = 'Error in parse(text = input): <text>:3:6: unexpected symbol'
    expect(scriptRuntimeIssue(document, cell)).toEqual({ error, line: 3 })
    const repeated = failed('R', 'print(missing)\nprint(missing)', ['Error in print(missing): object not found'])
    expect(scriptRuntimeIssue(repeated.document, repeated.cell)).toEqual({ error: repeated.error })
  })

  it('keeps the error but omits the line for invalid offsets in the previous draft', () => {
    const { document, cell, error } = failed('R', 'x <- 1\nunknown()', [], { code: 'unknown()', from: 3 })
    expect(scriptRuntimeIssue(document, cell)).toEqual({ error })
  })

  it('finds a missing R object on only one line, ignoring quoted strings and comments', () => {
    const { document, cell, error } = failed('R', '# missing\nx <- "missing"\nprint(missing + missing)', [])
    error.evalue = "Error: object 'missing' not found"
    expect(scriptRuntimeIssue(document, cell)).toEqual({ error, line: 3 })
    const repeated = failed('R', 'x <- missing\nprint(missing)', ["Error: object 'missing' not found"])
    expect(scriptRuntimeIssue(repeated.document, repeated.cell)).toEqual({ error: repeated.error })
  })

  it('locates a dplyr error when just one missing field identifies the source line', () => {
    const { document, cell, error } = failed('R', 'frame <- data.frame(site = 1)\ndplyr::select(frame, ste)', [])
    error.evalue = "Error in \x60dplyr::select()\x60:\n! Can't select columns that don't exist.\n✖ Column \x60ste\x60 doesn't exist."
    expect(scriptRuntimeIssue(document, cell)).toEqual({ error, line: 2 })
    error.evalue += '\n✖ Column \x60ctry\x60 does not exist.'
    expect(scriptRuntimeIssue(document, cell)).toEqual({ error })
  })

  it('locates a single executable line and omits interrupted, stale or unattached results', () => {
    const { document, cell, error } = failed('R', '\nunknown()\n', [])
    expect(scriptRuntimeIssue(document, cell)).toEqual({ error, line: 2 })
    expect(scriptRuntimeIssue(document, { ...cell, interrupted: true })).toBeUndefined()
    expect(scriptRuntimeIssue(document, { ...cell, orphan: true })).toBeUndefined()
    expect(scriptRuntimeIssue(document, { ...cell, languageKnown: false })).toBeUndefined()
    expect(scriptRuntimeIssue({ ...document, running: true }, cell)).toBeUndefined()
    expect(scriptRuntimeIssue(document)).toBeUndefined()
  })
})
