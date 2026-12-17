import { CompletionContext } from '@codemirror/autocomplete'
import { EditorState } from '@codemirror/state'
import { describe, expect, it, vi } from 'vitest'
import { codeLanguage } from '../../src/ui/code-editor-extensions.js'
import { editorFieldAccess, editorKernelCompletion } from '../../src/ui/editor-kernel-completion.js'
import type { EditorKernelLanguage, EditorKernelLookup } from '../../src/ui/editor-kernel-objects.js'

function context(marked: string, language: EditorKernelLanguage, explicit = false) {
  const pos = marked.indexOf('¦')
  const state = EditorState.create({ doc: marked.replace('¦', ''), selection: { anchor: pos }, extensions: [codeLanguage(language)] })
  return new CompletionContext(state, pos, explicit)
}
const record = (name: string, members: string[], type = 'data.frame') => ({ name, type, preview: '', previewTruncated: false, members })

describe('kernel field completions', () => {
  it('replaces a Python quoted prefix, escapes quotes and keeps existing closing delimiters', async () => {
    const load = vi.fn(async () => [record('frame', ['soil "water"', 'soil moisture'], 'dict')])
    const source = editorKernelCompletion('python', () => ({ revision: 'live', load }))!
    const input = context('print(frame["so¦"])', 'python')
    const result = await source(input)
    expect(load).toHaveBeenCalledWith({ symbol: 'frame', candidates: 'members' })
    expect(result?.from).toBe(input.pos - 2)
    expect(result?.options).toEqual(expect.arrayContaining([expect.objectContaining({ label: 'soil "water"', apply: 'soil \\"water\\"' })]))
    expect((await source(context('frame["so¦', 'python')))?.options[1]?.apply).toBe('soil moisture"]')
    expect(await source(context('frame.so¦', 'python'))).toBeNull()
  })
  it('supports R fields and exports with the exact receiver and backticks for fields with spaces', async () => {
    const load = vi.fn(async (request: EditorKernelLookup) => [record(request.symbol!, ['soil moisture', 'season'])])
    const source = editorKernelCompletion('R', () => ({ revision: 'live', load }))!
    expect((await source(context('样点.数据$so¦', 'R')))?.options[0]?.apply).toBe("`soil moisture`")
    expect(load).toHaveBeenLastCalledWith({ symbol: '样点.数据', candidates: 'members' })
    expect((await source(context('stats::se¦', 'R')))?.options[1]?.label).toBe('season')
    expect(load).toHaveBeenLastCalledWith({ symbol: 'stats', candidates: 'exports' })
  })
  it('does not mix comments, strings or qualified receiver names into kernel queries', async () => {
    const load = vi.fn(async () => [])
    const source = editorKernelCompletion('python', () => ({ revision: 'live', load }))!
    for (const text of ['# frame.so¦', 'note = "frame.so¦"', 'module.frame.so¦']) {
      const input = context(text, 'python', true)
      expect(editorFieldAccess(input.state, input.pos, 'python')).toBeUndefined()
      expect(await source(input)).toBeNull()
    }
    expect(load).not.toHaveBeenCalled()
  })
  it('uses the inventory on explicit request and drops replies from an earlier kernel revision', async () => {
    let revision = 'before'
    const load = vi.fn(async () => { revision = 'after'; return [record('frame', [])] })
    const source = editorKernelCompletion('python', () => ({ revision, load }))!
    expect(await source(context('fr¦', 'python'))).toBeNull()
    expect(load).not.toHaveBeenCalled()
    expect(await source(context('fr¦', 'python', true))).toBeNull()
    expect(load).toHaveBeenCalledWith({ candidates: 'names' })
  })
})
