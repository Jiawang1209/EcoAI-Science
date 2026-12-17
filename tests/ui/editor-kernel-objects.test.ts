import { EditorState } from '@codemirror/state'
import { describe, expect, it } from 'vitest'
import { codeLanguage } from '../../src/ui/code-editor-extensions.js'
import { editorObjectAt } from '../../src/ui/editor-kernel-objects.js'

function objectAt(source: string, language: 'python' | 'R') {
  const pos = source.indexOf('¦')
  const doc = source.replace('¦', '')
  return editorObjectAt(EditorState.create({ doc, extensions: [codeLanguage(language)] }), pos, 1, language)?.name
}

describe('kernel object hover names', () => {
  it('only identifies bare Python names and receivers outside comments and strings', () => {
    expect(objectAt('print(sa¦mple)', 'python')).toBe('sample')
    expect(objectAt('sa¦mple.season', 'python')).toBe('sample')
    expect(objectAt('sample.se¦ason', 'python')).toBeUndefined()
    expect(objectAt('print("sa¦mple")', 'python')).toBeUndefined()
    expect(objectAt('# sa¦mple', 'python')).toBeUndefined()
  })

  it('uses the full R identifier, including dots and simple backtick identifiers', () => {
    expect(objectAt('样点.¦数据', 'R')).toBe('样点.数据')
    expect(objectAt('print(`field ¦samples`)', 'R')).toBe('field samples')
    expect(objectAt('sample $ se¦ason', 'R')).toBeUndefined()
    expect(objectAt('base::pr¦int', 'R')).toBeUndefined()
  })
})
