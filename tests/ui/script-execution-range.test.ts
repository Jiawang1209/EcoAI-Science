import { EditorSelection, EditorState } from '@codemirror/state'
import { describe, expect, it } from 'vitest'
import { codeLanguage } from '../../src/ui/code-editor-extensions.js'
import { scriptExecutionRange } from '../../src/ui/script-execution-range.js'

function cursor(text: string, language: 'python' | 'R', at: string) {
  const anchor = text.replace(/\r\n/g, '\n').indexOf(at)
  return EditorState.create({
    doc: text, selection: { anchor },
    extensions: [codeLanguage(language), EditorState.lineSeparator.of(text.includes('\r\n') ? '\r\n' : '\n')],
  })
}

describe('script execution ranges', () => {
  it('runs a complete Python expression with CRLF and skips blank or comment lines on advance', () => {
    const state = cursor('before = 9\r\nprint(\r\n    40 + 2\r\n)\r\n\r\n# measured\r\nprint(999)\r\n', 'python', '40 +')
    const { range, next } = scriptExecutionRange(state, 'python', 'statement')
    expect(range).toMatchObject({ text: 'print(\r\n    40 + 2\r\n)', fromLine: 2, toLine: 4 })
    expect(next).toBe(state.doc.line(7).from)
  })

  it('chooses the containing decorated Python function and separates same-line statements', () => {
    const before = '@catalog\ndef score():\n    return 42\n\na = 1; print(score())'
    expect(scriptExecutionRange(cursor(before, 'python', 'return'), 'python', 'function').range.text)
      .toBe('@catalog\ndef score():\n    return 42')
    const { range, next } = scriptExecutionRange(cursor(before, 'python', 'a ='), 'python', 'statement')
    expect(range.text).toBe('a = 1')
    expect(next).toBe(before.indexOf('print'))
    expect(scriptExecutionRange(cursor(before, 'python', 'print'), 'python', 'statement').range.text).toBe('print(score())')
  })

  it('keeps a manual selection exact and rejects multiple independent cursors', () => {
    const state = cursor('left = 1\nright = 2\n', 'python', 'left')
    const end = state.doc.line(2).from
    const selected = state.update({ selection: { anchor: end, head: 0 } }).state
    expect(scriptExecutionRange(selected, 'python', 'statement').range.text).toBe('left = 1\n')
    const multiple = EditorState.create({
      doc: state.doc,
      extensions: [codeLanguage('python'), EditorState.allowMultipleSelections.of(true)],
      selection: EditorSelection.create([EditorSelection.cursor(0), EditorSelection.cursor(end)]),
    })
    expect(multiple.selection.ranges).toHaveLength(2)
    expect(() => scriptExecutionRange(multiple, 'python', 'statement')).toThrow('请只保留一个光标或选区')
  })

  it('keeps R pipes, if/else blocks and multi-line raw strings in their own complete statements', () => {
    const r = 'result <- c(20, 22) |>\n  sum()\nif (any(c(TRUE, FALSE))) {\n  print(result)\n} else {\n  print(0)\n}\nvalue <- r"--(\n)]}; # %%\n)--"\nprint(999)'
    expect(scriptExecutionRange(cursor(r, 'R', 'sum()'), 'R', 'statement').range.text).toBe('result <- c(20, 22) |>\n  sum()')
    expect(scriptExecutionRange(cursor(r, 'R', 'print(0)'), 'R', 'statement').range.text).toBe(r.slice(r.indexOf('if ('), r.indexOf('\nvalue')))
    expect(scriptExecutionRange(cursor(r, 'R', ')]};'), 'R', 'statement').range.text).toBe('value <- r"--(\n)]}; # %%\n)--"')
  })

  it('supports plain and shorthand R function definitions, section markers, and exact lines', () => {
    const r = 'raise <- "outside"\n# First ----\nmeasure <- \\(x)\n  x * 2\nprint(measure(21))\n# %%\nprint(987) # adjacent marker\n'
    expect(scriptExecutionRange(cursor(r, 'R', 'x * 2'), 'R', 'function').range.text).toBe('measure <- \\(x)\n  x * 2')
    expect(scriptExecutionRange(cursor(r, 'R', 'print(measure'), 'R', 'line').range.text).toBe('print(measure(21))')
    expect(scriptExecutionRange(cursor(r, 'R', '# %%'), 'R', 'section').range.text).toBe('print(987) # adjacent marker\n')
    expect(scriptExecutionRange(cursor('print(42) # trailing', 'R', 'trailing'), 'R', 'statement').range.text).toBe('print(42)')
  })

  it('rejects incomplete statements and ignores section-like text inside literals', () => {
    expect(() => scriptExecutionRange(cursor('print(42\n', 'python', '42'), 'python', 'statement')).toThrow('无法确认完整表达式')
    expect(() => scriptExecutionRange(cursor('value <- (\n  42 +\n', 'R', '42'), 'R', 'statement')).toThrow('无法确认完整表达式')
    expect(() => scriptExecutionRange(cursor('foo = """\n# %%\n"""\nprint(1)\n', 'python', 'print'), 'python', 'section')).toThrow('# %%')
  })
})
