import { EditorSelection, EditorState } from '@codemirror/state'
import { describe, expect, it } from 'vitest'
import { codeLanguage } from '../../src/ui/code-editor-extensions.js'
import { scriptCallSignature } from '../../src/ui/editor-script-signature.js'

function signature(marked: string, language: 'python' | 'R') {
  const head = marked.indexOf('¦')
  const doc = marked.replace('¦', '')
  return scriptCallSignature(EditorState.create({ doc, selection: { anchor: head }, extensions: [codeLanguage(language)] }), language)
}

describe('local function signatures', () => {
  it('uses Python definitions with nested defaults and matches a multiline call', () => {
    expect(signature('def measure(value, factor=round(2.1)):\n    return value\nmeasure(\n    21, ¦', 'python'))
      .toBe('measure(value, factor=round(2.1))')
    expect(signature('def measure(value):\n    return value\nmeasure(21)¦', 'python')).toBeUndefined()
  })

  it('selects the closest Python scope without showing signatures for attribute calls or strings', () => {
    const doc = 'def measure(value):\n    return value\ndef outer():\n    def measure(x, y=2):\n        return x * y\n    measure(1, ¦)\n'
    expect(signature(doc, 'python')).toBe('measure(x, y=2)')
    expect(signature(doc.replace('¦', '2') + 'measure(¦)', 'python')).toBe('measure(value)')
    expect(signature(doc.replace('¦', '2') + 'other.measure(¦)', 'python')).toBeUndefined()
    expect(signature(doc.replace('¦', '2') + 's = "measure(¦)"', 'python')).toBeUndefined()
  })

  it('finds R functions and shorthand lambdas without interpreting quoted delimiters', () => {
    const doc = 'measure <- function(value, labels = c(")", "(")) value\nother\nmeasure(\n  list(21), ¦)'
    expect(signature(doc, 'R')).toBe('measure(value, labels = c(")", "("))')
    expect(signature('measure <- \\(x, k=2) x * k\nmeasure(¦)', 'R')).toBe('measure(x, k=2)')
    expect(signature('measure <- function(x) x\npkg::measure(¦)', 'R')).toBeUndefined()
    expect(signature('measure <- function(x) x\ntab$measure(¦)', 'R')).toBeUndefined()
    expect(signature('measure <- function(x) x\n# measure(¦)', 'R')).toBeUndefined()
  })

  it('does not show a single signature for several cursors', () => {
    const doc = 'measure <- function(x) x\nmeasure(1)\nmeasure(2)\n'
    const selection = EditorSelection.create([EditorSelection.cursor(doc.indexOf('1')), EditorSelection.cursor(doc.indexOf('2'))])
    const state = EditorState.create({ doc, selection, extensions: [codeLanguage('R'), EditorState.allowMultipleSelections.of(true)] })
    expect(scriptCallSignature(state, 'R')).toBeUndefined()
  })
})
