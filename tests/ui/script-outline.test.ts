import { EditorState } from '@codemirror/state'
import { expect, it } from 'vitest'
import { codeLanguage } from '../../src/ui/code-editor-extensions.js'
import { scriptOutline } from '../../src/ui/script-outline.js'

it('lists Python functions, classes, assignments and section markers with source ranges', () => {
  const doc = ['# %% trial', '@timed', 'def calculate(x):', '    value = x + 1', '    return value', '', 'class Analysis:', '    pass', '', 'text = """', '# %% literal text', '"""'].join('\n')
  const outline = scriptOutline(EditorState.create({ doc, extensions: codeLanguage('python') }), 'python')
  expect(outline?.map(({ name, line, kind }) => ({ name, line, kind }))).toEqual([
    { name: '# %% trial', line: 1, kind: 'section' }, { name: 'calculate', line: 2, kind: 'function' },
    { name: 'value', line: 4, kind: 'variable' }, { name: 'Analysis', line: 7, kind: 'class' },
    { name: 'text', line: 10, kind: 'variable' },
  ])
  expect(outline?.find(item => item.name === 'calculate')?.end).toBe(5)
})

it('lists R functions and assignments without interpreting the source', () => {
  const doc = '# preparation ----\nestimate <- function(a) {\n  a + 1\n}\nscore = estimate(3)'
  expect(scriptOutline(EditorState.create({ doc, extensions: codeLanguage('R') }), 'R')).toEqual([
    { name: '# preparation ----', line: 1, end: 1, kind: 'section' },
    { name: 'estimate', line: 2, end: 4, kind: 'function' },
    { name: 'score', line: 5, end: 5, kind: 'variable' },
  ])
})
