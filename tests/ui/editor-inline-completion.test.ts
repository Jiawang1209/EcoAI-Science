import { afterEach, expect, it, vi } from 'vitest'
import { EditorView } from '@codemirror/view'
import { editorInlineCompletion, requestInlineCompletion } from '../../src/ui/editor-inline-completion.js'

let view: EditorView | undefined
afterEach(() => { view?.destroy(); document.body.replaceChildren(); vi.useRealTimers() })

function editorFor(automatic: boolean) {
  const suggest = vi.fn<() => Promise<{ text: string }>>()
  const cancel = vi.fn(async () => {})
  const report = vi.fn()
  const parent = document.body.appendChild(document.createElement('div'))
  const editor = new EditorView({
    parent, doc: 'result = ',
    extensions: [editorInlineCompletion(() => ({
      sessionId: 'session', language: 'python', automatic, port: { suggest, cancel }, report,
    }))],
  })
  editor.dispatch({ selection: { anchor: editor.state.doc.length } })
  editor.focus()
  view = editor
  return { editor, suggest, cancel, report }
}

it('cancels a model request after the cursor leaves and does not display a result when it returns', async () => {
  const { editor, suggest, cancel } = editorFor(false)
  let finish!: (result: { text: string }) => void
  suggest.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
  requestInlineCompletion(editor)
  expect(suggest).toHaveBeenCalledOnce()
  const end = editor.state.doc.length
  editor.dispatch({ selection: { anchor: end - 1 } })
  editor.dispatch({ selection: { anchor: end } })
  expect(cancel).toHaveBeenCalledOnce()
  finish({ text: '42' })
  await Promise.resolve()
  expect(editor.dom.querySelector('.cm-inline-ai-suggestion')).toBeNull()
  expect(editor.state.sliceDoc()).toBe('result = ')
})

it('only debounces typing when opted in and cancels scheduled work on unmount', async () => {
  vi.useFakeTimers()
  const { editor, suggest } = editorFor(true)
  const end = editor.state.doc.length
  const type = (from: number, insert: string) =>
    editor.dispatch({ changes: { from, insert }, selection: { anchor: from + insert.length }, userEvent: 'input.type' })
  type(end, '4')
  await vi.advanceTimersByTimeAsync(850)
  expect(suggest).not.toHaveBeenCalled()
  type(end + 1, '2')
  await vi.advanceTimersByTimeAsync(50)
  expect(suggest).not.toHaveBeenCalled()
  editor.destroy()
  view = undefined
  await vi.advanceTimersByTimeAsync(900)
  expect(suggest).not.toHaveBeenCalled()
})
