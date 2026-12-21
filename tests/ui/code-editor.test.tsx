import { EditorState, StateEffect } from '@codemirror/state'
import { EN } from '../../src/ui/i18n/en.js'
import { setLang } from '../../src/ui/i18n/index.js'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { EditorView } from '@codemirror/view'
import { undo } from '@codemirror/commands'
import { closeCompletion, completionStatus, currentCompletions, startCompletion } from '@codemirror/autocomplete'
import { describe, expect, it, vi } from 'vitest'
import { CodeEditorPanel } from '../../src/ui/code-editor.js'
import { createCodeEditorStore, type EditorScope } from '../../src/ui/state/code-editor.js'
import { AgentMarkdown } from '../../src/ui/markdown.js'
import { ScriptPreview } from '../../src/ui/script-preview.js'
import { CodeEditingContext } from '../../src/ui/code-editing-context.js'

const scope: EditorScope = { key: 's', owner: { sessionId: 's' }, sessionId: 's', kind: 'native', label: '本机' }
// jsdom has no text layout. Real geometry is exercised by the Electron tests.
Object.defineProperties(Range.prototype, {
  getClientRects: { configurable: true, value: () => [] },
  getBoundingClientRect: { configurable: true, value: () => new DOMRect() },
})
function setup() {
  const run = vi.fn(async () => ({ cellId: 'cell-1' }))
  const save = vi.fn(async () => ({ path: '/workspace/analysis.py', version: 'v1', bytes: 8 }))
  const store = createCodeEditorStore({ read: vi.fn(), run, save })
  const id = store.openSource(scope, 'source', 'x = 1\nprint(x)', 'python')
  return { store, id, run, save }
}

describe('chat-first editor', () => {
  it('updates cached code and file entry labels when only the locale changes', async () => {
    const editing={openCode:vi.fn(),openFile:vi.fn()}
    render(<CodeEditingContext.Provider value={editing}>
      <AgentMarkdown text={'```python\nprint(42)\n```'} streaming={false}/>
      <ScriptPreview path="a.py" text="print(42)" mediaType="text/x-python"/>
    </CodeEditingContext.Provider>)
    await screen.findByRole('button',{name:'在旁边编辑'})
    expect(screen.getByRole('button',{name:'编辑脚本'})).toBeTruthy()
    act(()=>setLang('en'))
    expect(screen.getByRole('button',{name:'Open beside chat'})).toBeTruthy()
    expect(screen.getByRole('button',{name:EN['编辑脚本']!})).toBeTruthy()
  })

  it('keeps split editors mounted during focus changes and records a store edit in only the affected undo history', () => {
    const { store, id } = setup()
    store.setDraftPath(id, 'survey.py')
    const other = store.openSource(scope, 'second', 'value = 2', 'python')
    store.setDraftPath(other, 'statistics.py')
    const foreignScope = { ...scope, key: 'other-session', sessionId: 'other-session' }
    store.openSource(foreignScope, 'foreign', 'foreign = 0', 'python')
    store.activateDocument(scope.key, id)
    const renderScope = (scopeKey: string) => <CodeEditorPanel store={store} scopeKey={scopeKey} cells={[]} onClose={() => {}} />
    const screenState = render(renderScope(scope.key))
    fireEvent.change(screen.getByRole('combobox', { name: '并排编辑' }), { target: { value: other } })
    const pane = (name: string) => EditorView.findFromDOM(screen.getByRole('textbox', { name }))!
    const left = pane('左栏 · survey.py'), right = pane('右栏 · statistics.py')
    act(() => right.focus())
    expect(store.current(scope.key)?.id).toBe(other)
    expect(pane('左栏 · survey.py')).toBe(left)
    expect(pane('右栏 · statistics.py')).toBe(right)
    act(() => store.edit(id, 'renamed = 1\nprint(renamed)'))
    expect(left.state.sliceDoc()).toBe('renamed = 1\nprint(renamed)')
    expect(right.state.sliceDoc()).toBe('value = 2')
    act(() => undo(left))
    expect(store.$documents.get()[id]?.text).toBe('x = 1\nprint(x)')
    expect(store.current(scope.key)?.id).toBe(other)
    screenState.rerender(renderScope(foreignScope.key))
    expect(pane('脚本代码编辑器').state.sliceDoc()).toBe('foreign = 0')
    screenState.rerender(renderScope(scope.key))
    expect(pane('右栏 · statistics.py').state.sliceDoc()).toBe('value = 2')
  })

  it('does not advance a smart-run cursor that moved while the kernel accepted the expression', async () => {
    const { store, run } = setup()
    let finish!: (result: { cellId: string }) => void
    run.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
    render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={() => {}} />)
    const field = screen.getByRole('textbox', { name: '脚本代码编辑器' })
    const view = EditorView.findFromDOM(field)!
    act(() => {
      view.focus()
      view.dispatch({ selection: { anchor: 1 } })
    })
    fireEvent.keyDown(field, { key: 'Enter', shiftKey: true })
    await waitFor(() => expect(run).toHaveBeenCalledWith(scope, 'python', 'x = 1', undefined, undefined, {previewOnly:true}))
    act(() => view.dispatch({ selection: { anchor: 3 } }))
    await act(async () => finish({ cellId: 'delayed' }))
    expect(view.state.selection.main.head).toBe(3)
  })

  it('retains undo and selection after closing and reopening the same draft', () => {
    const {store}=setup()
    const first=render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={()=>{}} />)
    const view=EditorView.findFromDOM(screen.getByRole('textbox',{name:'脚本代码编辑器'}))!
    act(()=>view.dispatch({changes:{from:0,to:view.state.doc.length,insert:'retained = 42'},selection:{anchor:3}}))
    first.unmount()
    render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={()=>{}} />)
    const reopened=EditorView.findFromDOM(screen.getByRole('textbox',{name:'脚本代码编辑器'}))!
    expect(reopened.state.sliceDoc()).toBe('retained = 42')
    expect(reopened.state.selection.main.anchor).toBe(3)
    act(()=>undo(reopened))
    expect(store.current('s')?.text).toBe('x = 1\nprint(x)')
  })

  it('keeps independent undo histories while switching documents', () => {
    const {store}=setup()
    render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={()=>{}} />)
    const current=()=>EditorView.findFromDOM(screen.getByRole('textbox',{name:'脚本代码编辑器'}))!
    act(()=>current().dispatch({changes:{from:0,to:current().state.doc.length,insert:'first modified'}}))
    act(()=>store.openSource(scope,'second','second original','python'))
    act(()=>current().dispatch({changes:{from:0,to:current().state.doc.length,insert:'second modified'}}))
    act(()=>store.openSource(scope,'source','ignored','python'))
    expect(current().state.sliceDoc()).toBe('first modified')
    act(()=>undo(current()))
    expect(current().state.sliceDoc()).toBe('x = 1\nprint(x)')
    act(()=>store.openSource(scope,'second','ignored','python'))
    act(()=>undo(current()))
    expect(current().state.sliceDoc()).toBe('second original')
  })

  it('changes the editor accessible language without replacing its draft, selection or undo history', () => {
    const {store,id}=setup()
    render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={()=>{}} />)
    const view=EditorView.findFromDOM(screen.getByRole('textbox',{name:'脚本代码编辑器'}))!
    act(()=>view.dispatch({changes:{from:0,to:view.state.doc.length,insert:'retained = 42'},selection:{anchor:3}}))
    act(()=>setLang('en'))
    expect(EditorView.findFromDOM(screen.getByRole('textbox',{name:'Script source editor'}))).toBe(view)
    expect(store.current('s')?.text).toBe('retained = 42')
    expect(view.state.selection.main.anchor).toBe(3)
    act(()=>undo(view))
    expect(store.current('s')?.text).toBe('x = 1\nprint(x)')
  })

  it('toggles visual wrapping without changing draft bytes, selection, undo or selected execution', async () => {
    const { store, save, run } = setup()
    const original = 'x = 1\r\nprint("' + 'long text '.repeat(20) + '")'
    const id = store.openSource(scope, 'wrapped-selection', original, 'python')
    render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={() => {}} />)
    const view = EditorView.findFromDOM(screen.getByRole('textbox', { name: '脚本代码编辑器' }))!
    const toggle = screen.getByRole('button', { name: /^自动换行$/ })
    expect(toggle.getAttribute('aria-pressed')).toBe('true')
    expect(view.contentDOM.classList.contains('cm-lineWrapping')).toBe(true)
    act(() => {
      view.dispatch({ changes: { from: 4, to: 5, insert: '2' } })
      view.dispatch({ selection: { anchor: view.state.doc.line(2).from, head: view.state.doc.length } })
    })
    const edited = store.$documents.get()[id]!
    const selection = view.state.selection.main
    fireEvent.click(toggle)
    expect(view.contentDOM.classList.contains('cm-lineWrapping')).toBe(false)
    fireEvent.click(toggle)
    expect(view.contentDOM.classList.contains('cm-lineWrapping')).toBe(true)
    expect(EditorView.findFromDOM(screen.getByRole('textbox', { name: '脚本代码编辑器' }))).toBe(view)
    expect(store.$documents.get()[id]?.text).toBe(edited.text)
    expect(view.state.selection.main.eq(selection)).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: /^运行选区$/ }))
    await waitFor(() => expect(run).toHaveBeenCalledWith(scope, 'python', original.split('\r\n')[1], undefined, undefined, {previewOnly:true}))
    expect(save).not.toHaveBeenCalled()
    act(() => { undo(view) })
    expect(store.$documents.get()[id]?.text).toBe(original)
  })

  it('remembers the wrap choice when the editor is reopened and another language is opened', () => {
    const { store } = setup()
    const panel = render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /^自动换行$/ }))
    panel.unmount()
    store.openSource(scope, 'another-language', 'print("long R line")', 'R')
    render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={() => {}} />)
    expect(screen.getByRole('button', { name: /^自动换行$/ }).getAttribute('aria-pressed')).toBe('false')
    expect(EditorView.findFromDOM(screen.getByRole('textbox', { name: '脚本代码编辑器' }))!.contentDOM.classList.contains('cm-lineWrapping')).toBe(false)
  })

  it.each([['python', 'shared_value = 42\npri', 'print'], ['R', 'shared_value <- 42\nmea', 'mean']])('completes %s builtins and document identifiers without saving or running', async (language, text, builtin) => {
    const { store, save, run } = setup()
    const id = store.openSource(scope, 'completion', text, language)
    render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={() => {}} />)
    const editor = screen.getByRole('textbox', { name: '脚本代码编辑器' })
    const view = EditorView.findFromDOM(editor)!
    act(() => { view.dispatch({ selection: { anchor: view.state.doc.length } }); view.focus(); startCompletion(view) })
    await waitFor(() => expect(currentCompletions(view.state).some(c => c.label === builtin)).toBe(true))
    fireEvent.keyDown(editor, { key: 'Tab', code: 'Tab', keyCode: 9 })
    expect(store.$documents.get()[id]?.text.endsWith(builtin)).toBe(true)
    act(() => { undo(view); closeCompletion(view); view.dispatch({ changes: { from: view.state.doc.line(2).from, to: view.state.doc.length, insert: 'shared_v' }, selection: { anchor: view.state.doc.line(2).from + 8 } }); startCompletion(view) })
    await waitFor(() => expect(currentCompletions(view.state).some(c => c.label === 'shared_value')).toBe(true))
    expect(save).not.toHaveBeenCalled(); expect(run).not.toHaveBeenCalled()
  })

  it.each([
    ['python', '# pri'], ['python', 'text = "pri'],
    ['R', '# mea'], ['R', 'text <- "mea'], ['R', 'text <- r"(first "\nmea'],
  ])('does not offer completions inside %s comments or literal text: %s', async (language, text) => {
    const { store } = setup()
    store.openSource(scope, 'no-completion', text, language)
    render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={() => {}} />)
    const view = EditorView.findFromDOM(screen.getByRole('textbox', { name: '脚本代码编辑器' }))!
    act(() => { view.dispatch({ selection: { anchor: view.state.doc.length } }); view.focus(); startCompletion(view) })
    await waitFor(() => expect(completionStatus(view.state)).toBeNull())
    expect(currentCompletions(view.state)).toEqual([])
  })

  it.each([
    ['r', '', '(', ')'], ['R', '--', '(', ')'],
    ['r', '', '[', ']'], ['R', '-', '[', ']'],
    ['r', '', '{', '}'], ['R', '---', '{', '}'],
  ].flatMap(variant => ['"', "'"].map(quote => [quote, ...variant])))('preserves multiline raw R literal quoted with %s: %s%s%s', (quote, prefix, dashes, open, close) => {
    const { store } = setup()
    const literal = `${prefix}${quote}${dashes}${open}first ${quote}\n    literal spaces\n\n  last${close}${dashes}${quote}`
    const text = `if (TRUE) {\n    x <- ${literal}\n    print(x)\n}`
    const id = store.openSource(scope, 'raw-indent', text, 'R')
    render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={() => {}} />)
    const view = EditorView.findFromDOM(screen.getByRole('textbox', { name: '脚本代码编辑器' }))!
    fireEvent.click(screen.getByRole('button', { name: /^整理缩进$/ }))
    expect(store.$documents.get()[id]?.text).toBe(`if (TRUE) {\n  x <- ${literal}\n  print(x)\n}`)
    act(() => { undo(view) })
    expect(store.$documents.get()[id]?.text).toBe(text)
  })

  it.each([
    ['python', 'if True:\n  text = """keep\n    literal spaces\n  """\n  print(text)', 'if True:\n    text = """keep\n    literal spaces\n  """\n    print(text)'],
    ['R', 'if (TRUE) {\n    print("keep # spaces") # comment\n}', 'if (TRUE) {\n  print("keep # spaces") # comment\n}'],
    ['R', 'if (TRUE) {\n    x <- "first\n    inner spaces\n  last"\n    print(x)\n}', 'if (TRUE) {\n  x <- "first\n    inner spaces\n  last"\n  print(x)\n}'],
  ])('tidies %s indentation as one undoable draft edit without saving or running', (language, text, expected) => {
    const { store, save, run } = setup()
    const id = store.openSource(scope, 'indent', text, language)
    render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={() => {}} />)
    const view = EditorView.findFromDOM(screen.getByRole('textbox', { name: '脚本代码编辑器' }))!
    fireEvent.click(screen.getByRole('button', { name: /^整理缩进$/ }))
    expect(store.$documents.get()[id]?.text).toBe(expected)
    expect(save).not.toHaveBeenCalled()
    expect(run).not.toHaveBeenCalled()
    act(() => { undo(view) })
    expect(store.$documents.get()[id]?.text).toBe(text)
  })

  it('tidies only selected lines and preserves CRLF', () => {
    const { store } = setup()
    const text = 'if True:\r\n  print("one")\r\n  print("two")'
    const id = store.openSource(scope, 'selection-indent', text, 'python')
    render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={() => {}} />)
    const view = EditorView.findFromDOM(screen.getByRole('textbox', { name: '脚本代码编辑器' }))!
    act(() => { view.dispatch({ selection: { anchor: view.state.doc.line(2).from, head: view.state.doc.line(3).from } }) })
    fireEvent.click(screen.getByRole('button', { name: /^整理缩进$/ }))
    expect(store.$documents.get()[id]?.text).toBe('if True:\r\n    print("one")\r\n  print("two")')
  })

  it('visually distinguishes keywords, strings, numbers and comments', () => {
    const { store } = setup()
    store.openSource(scope, 'colors', 'if True:\n    print("sample", 42) # note', 'python')
    const { container } = render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={() => {}} />)
    expect(container.querySelector('.cm-code-keyword')?.textContent).toBe('if')
    expect(container.querySelector('.cm-code-string')?.textContent).toBe('"sample"')
    expect(container.querySelector('.cm-code-number')?.textContent).toBe('42')
    expect(container.querySelector('.cm-code-comment')?.textContent).toBe('# note')
  })

  it('maps the selected code through the shortcut edit and keeps undo across parent rerenders', () => {
    const { store } = setup()
    const text = 'if True:\n  print("one")\n  print("two")'
    const id = store.openSource(scope, 'shortcut-indent', text, 'python')
    const panel = render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={() => {}} />)
    const editor = screen.getByRole('textbox', { name: '脚本代码编辑器' })
    const view = EditorView.findFromDOM(editor)!
    act(() => { view.dispatch({ selection: { anchor: text.indexOf('print'), head: text.indexOf('\n', 10) } }) })
    fireEvent.keyDown(editor, { key: 'F', code: 'KeyF', keyCode: 70, ctrlKey: true, shiftKey: true })
    expect(store.$documents.get()[id]?.text).toBe('if True:\n    print("one")\n  print("two")')
    expect(view.state.sliceDoc(view.state.selection.main.from, view.state.selection.main.to)).toBe('print("one")')
    panel.rerender(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={() => {}} />)
    expect(EditorView.findFromDOM(screen.getByRole('textbox', { name: '脚本代码编辑器' }))).toBe(view)
    act(() => { undo(view) })
    expect(store.$documents.get()[id]?.text).toBe(text)
  })

  it('disables syntax indentation for an unsupported language and keeps its text unchanged', () => {
    const { store, save, run } = setup()
    const text = '  plain text\n    keep spaces'
    const id = store.openSource(scope, 'plain-indent', text, 'text')
    render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={() => {}} />)
    const button = screen.getByRole('button', { name: /^整理缩进$/ })
    expect(button.hasAttribute('disabled')).toBe(true)
    fireEvent.click(button)
    fireEvent.keyDown(screen.getByRole('textbox', { name: '脚本代码编辑器' }), { key: 'F', code: 'KeyF', keyCode: 70, ctrlKey: true, shiftKey: true })
    expect(store.$documents.get()[id]?.text).toBe(text)
    expect(save).not.toHaveBeenCalled()
    expect(run).not.toHaveBeenCalled()
  })

  it('saves a named draft and runs exactly the current CodeMirror selection', async () => {
    const { store, save, run } = setup()
    render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={() => {}} />)
    fireEvent.change(screen.getByRole('textbox', { name: '脚本保存路径' }), { target: { value: 'analysis.py' } })
    fireEvent.click(screen.getByRole('button', { name: '保存脚本' }))
    await waitFor(() => expect(save).toHaveBeenCalledWith(scope, 'analysis.py', 'x = 1\nprint(x)', null))
    const view = EditorView.findFromDOM(screen.getByRole('textbox', { name: '脚本代码编辑器' }))!
    act(() => view.dispatch({ selection: { anchor: 6, head: 14 } }))
    fireEvent.click(screen.getByRole('button', { name: '运行选区' }))
    await waitFor(() => expect(run).toHaveBeenCalledWith(scope, 'python', 'print(x)', undefined, undefined, {previewOnly:true}))
    expect(screen.getByRole('button', { name: '运行结果' }).getAttribute('aria-expanded')).toBe('true')
    act(() => view.dispatch({ changes: { from: 4, to: 5, insert: '2' } }))
    expect(screen.getByText('代码已修改，结果待更新')).toBeTruthy()
  })

  it('sends selected code to the original conversation without submitting a message', () => {
    const { store } = setup(), ask = vi.fn()
    render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={() => {}} onAsk={ask} />)
    expect(screen.queryByRole('button', { name: '带入对话' })).toBeNull()
    const view = EditorView.findFromDOM(screen.getByRole('textbox', { name: '脚本代码编辑器' }))!
    act(() => view.dispatch({ selection: { anchor: 6, head: 14 } }))
    fireEvent.click(screen.getByRole('button', { name: '带入对话' }))
    expect(ask).toHaveBeenCalledWith(expect.stringContaining('print(x)'))
    expect(ask.mock.calls[0]?.[0]).toContain('L2')
  })

  it('shows only the matching execution output and keeps errors visible', async () => {
    const { store, id } = setup()
    await store.run(id)
    render(<CodeEditorPanel store={store} scopeKey="s" cells={[
      { id: 'old', n: 1, who: 'you', language: 'python', languageKnown: true, code: 'old', status: 'ok', outputs: [] },
      { id: 'cell-1', n: 2, who: 'you', language: 'python', languageKnown: true, code: 'x = 1\nprint(x)', status: 'error', outputs: [{type:'kernelOutput',id:'out-42',kernelInstanceId:'kernel-1',kernelRevision:0,output:{kind:'stream',stream:'stdout',text:'42\n'}}] },
    ]} onClose={() => {}} />)
    expect(screen.getByText('42')).toBeTruthy()
    expect(screen.getByText('执行失败，请检查当前会话中的错误详情')).toBeTruthy()
  })

  it.each(['reload', 'interrupt'] as const)('does not show a late %s error in another conversation', async operation => {
    let reject!: (error: Error) => void
    const pending = new Promise<never>((_, fail) => { reject = fail })
    const api = {
      read: vi.fn(async () => ({ path: '/work/a.py', text: 'print(1)', version: 'v1' })),
      save: vi.fn(async () => { throw new Error('A save conflict') }),
      run: vi.fn(() => new Promise<{ cellId: string }>(() => {})),
    }
    const store = createCodeEditorStore(api)
    const id = await store.openFile(scope, 'a.py')
    if (operation === 'reload') await store.save(id).catch(() => {})
    else void store.run(id)
    const view = render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={() => {}} onInterrupt={() => pending} />)
    if (operation === 'reload') {
      api.read.mockImplementation(() => pending)
      fireEvent.click(screen.getByRole('button', { name: '放弃草稿并重读' }))
    } else fireEvent.click(screen.getByRole('button', { name: '中断' }))
    act(() => { store.openSource({ ...scope, key: 'b', sessionId: 'b', owner: { sessionId: 'b' } }, 'b', 'print(2)', 'python') })
    view.rerender(<CodeEditorPanel store={store} scopeKey="b" cells={[]} onClose={() => {}} onInterrupt={() => pending} />)
    await act(async () => { reject(new Error('late A error')); await Promise.resolve() })
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('editor entry points', () => {
  it('opens complete conversation code with stable source identity but disables partial streaming code', async () => {
    const openCode = vi.fn(), actions = { openCode, openFile: vi.fn() }
    const view = render(<CodeEditingContext.Provider value={actions}><AgentMarkdown text={'```python\nprint(42)\n```'} streaming={false} /></CodeEditingContext.Provider>)
    fireEvent.click(await screen.findByRole('button', { name: '在旁边编辑' }))
    expect(openCode).toHaveBeenCalledWith(expect.objectContaining({ code: 'print(42)\n', language: 'python', source: expect.any(String) }))
    view.rerender(<CodeEditingContext.Provider value={actions}><AgentMarkdown text={'```python\nprint('} streaming /></CodeEditingContext.Provider>)
    expect(screen.getByRole('button', { name: '在旁边编辑' }).hasAttribute('disabled')).toBe(true)
  })

  it('opens script preview by path so the backend reads full versioned bytes', async () => {
    const openFile = vi.fn()
    render(<CodeEditingContext.Provider value={{ openCode: vi.fn(), openFile }}><ScriptPreview path="/project/data.py" text="preview bytes" mediaType="text/x-python" /></CodeEditingContext.Provider>)
    fireEvent.click(screen.getByRole('button', { name: '编辑脚本' }))
    expect(openFile).toHaveBeenCalledWith('/project/data.py')
  })
})

it.each([['python','\n'],['R','\n'],['python','\r\n'],['R','\r\n']])('replaces a whole multiline %s draft from beforeinput exactly and preserves %j on undo',(language,eol)=>{
 const {store,run,save}=setup()
 const original=['if True:','    print("old")'].join(eol!)
 const id=store.openSource(scope,'whole-native',original,language!)
 render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={()=>{}}/>)
 const editor=screen.getByRole('textbox',{name:'脚本代码编辑器'}),view=EditorView.findFromDOM(editor)!
 act(()=>view.dispatch({selection:{anchor:0,head:view.state.doc.length}}))
 const event=new InputEvent('beforeinput',{inputType:'insertText',data:'p',bubbles:true,cancelable:true})
 act(()=>editor.dispatchEvent(event))
 expect(event.defaultPrevented).toBe(true)
 expect(view.state.sliceDoc()).toBe('p')
 expect(store.$documents.get()[id]?.text).toBe('p')
 act(()=>undo(view))
 expect(view.state.sliceDoc()).toBe(original)
 expect(run).not.toHaveBeenCalled();expect(save).not.toHaveBeenCalled()
})
it('normalizes bulk input line breaks to the original CRLF draft without adding an empty line',()=>{
 const {store}=setup()
 store.openSource(scope,'whole-crlf','a = 1\r\nprint(a)','python')
 render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={()=>{}}/>)
 const editor=screen.getByRole('textbox',{name:'脚本代码编辑器'}),view=EditorView.findFromDOM(editor)!
 act(()=>view.dispatch({selection:{anchor:0,head:view.state.doc.length}}))
 const event=new InputEvent('beforeinput',{inputType:'insertText',data:'a = 2\nprint(a)',bubbles:true,cancelable:true})
 act(()=>editor.dispatchEvent(event))
 expect(event.defaultPrevented).toBe(true)
 expect(view.state.sliceDoc()).toBe('a = 2\r\nprint(a)')
})
it.each([
 {inputType:'insertCompositionText',data:'中',isComposing:true,cancelable:true},
 {inputType:'insertText',data:'中',isComposing:true,cancelable:true},
 {inputType:'insertText',data:'p',cancelable:false},
 {inputType:'insertText',data:null,cancelable:true},
])('leaves composition and non-cancelable/native-only inputs to CodeMirror: %j',options=>{
 const {store}=setup()
 render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={()=>{}}/>)
 const editor=screen.getByRole('textbox',{name:'脚本代码编辑器'}),view=EditorView.findFromDOM(editor)!
 act(()=>view.dispatch({selection:{anchor:0,head:view.state.doc.length}}))
 const event=new InputEvent('beforeinput',{...options,bubbles:true})
 act(()=>editor.dispatchEvent(event))
 expect(event.defaultPrevented).toBe(false)
})

it('does not replace a read-only source in a cancelable beforeinput event',()=>{
 const {store}=setup()
 render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={()=>{}}/>)
 const editor=screen.getByRole('textbox',{name:'脚本代码编辑器'}),view=EditorView.findFromDOM(editor)!
 act(()=>view.dispatch({effects:StateEffect.appendConfig.of(EditorState.readOnly.of(true)),selection:{anchor:0,head:view.state.doc.length}}))
 const original=view.state.sliceDoc()
 const event=new InputEvent('beforeinput',{inputType:'insertText',data:'p',bubbles:true,cancelable:true})
 act(()=>editor.dispatchEvent(event))
 expect(view.state.sliceDoc()).toBe(original)
})

it('shows remote stdout and recording progress before the notebook run settles',async()=>{
  let finish!:(result:{cellId:string})=>void
  const store=createCodeEditorStore({run:()=>new Promise(resolve=>{finish=resolve}),read:vi.fn(),save:vi.fn()})
  const id=store.openSource({...scope,owner:{connectionId:'server'}},'remote','print(42)','python')
  store.toggleOutput(id)
  const pending=store.run(id)
  const {container}=render(<CodeEditorPanel store={store} scopeKey="s" cells={[{
    n:1,id:'c',code:'print(42)',language:'python',languageKnown:true,who:'you',status:'running',
    progress:{mode:'script',phase:'recording',since:Date.now()-2400},
    outputs:[{type:'kernelOutput',id:'o',kernelInstanceId:'script-c',kernelRevision:0,output:{kind:'stream',stream:'stdout',text:'42.0'}}],
  }]} onClose={()=>{}}/>)
  try {
    expect(container.querySelector('[data-run-phase="recording"]')?.textContent).toContain('保存分析记录')
    expect(container.querySelector('.code-editor-output')?.textContent).toContain('42.0')
    expect(container.textContent).not.toContain('正在当前会话内核中执行')
  } finally {
    await act(async()=>{finish({cellId:'c'});await pending})
  }
})
