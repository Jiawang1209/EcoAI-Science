import { EditorState } from '@codemirror/state'
import { describe, expect, it } from 'vitest'
import { codeLanguage } from '../../src/ui/code-editor-extensions.js'
import { scriptDiagnostics } from '../../src/ui/editor-script-diagnostics.js'

function diagnostics(doc: string, language: 'python' | 'R') {
  const state = EditorState.create({ doc, extensions: [codeLanguage(language)] })
  return scriptDiagnostics(state, language).map(({ line, kind }) => [state.doc.lineAt(line).number, kind])
}

describe('live script diagnostics', () => {
  it('reports Python parse errors and marks a bare name as a draft hint', () => {
    expect(diagnostics('print(kernel_result)\nprint(] )\n', 'python')).toEqual([
      [2, 'syntax'], [1, 'name'],
    ])
    expect(diagnostics('kernel_result = 42\nprint(kernel_result)\n', 'python')).toEqual([])
  })

  it('locates mismatched R brackets and unfinished continuations without counting literal punctuation', () => {
    expect(diagnostics('value <- r"---(unmatched [ ) stuff)---"\nprint(value)\nprint(] )', 'R')).toEqual([
      [3, 'syntax'],
    ])
    expect(diagnostics('value <- 1\nvalue |>\n  # more to come\n', 'R')).toEqual([[2, 'syntax']])
    expect(diagnostics('value <- rawToChar(\n  as.raw(c(65, 66))\n) # ]\nprint(value)\n', 'R')).toEqual([])
    expect(diagnostics('x %foo#% y\nx %foo(% y\n', 'R')).toEqual([])
    expect(diagnostics('x %unfinished\ny\n', 'R')).toEqual([[1, 'syntax']])
  })

  it.each(['python', 'R'] as const)('ignores the contents of multiline literals and known constants in %s', language => {
    const literal = language === 'python' ? "'''\nprint(fake)\n'''" : 'r"(\nprint(fake)\n)"'
    expect(diagnostics(`${literal}\n# print(commented)\nprint(known)\nknown = 42\nprint(True)\n`, language)).toEqual([])
  })

  it('skips analysis outside the live editor size limit', () => {
    expect(diagnostics('#'.repeat(150_001) + '\nprint(unknown)\nprint(]', 'python')).toEqual([])
  })
})
