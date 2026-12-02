import { scriptEditForReply, scriptEditReplyHasContext } from '../../src/ui/code-editor-ai.js'
import type { TranscriptItem } from '../../src/protocol/index.js'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { EditorView } from '@codemirror/view'
import { undo } from '@codemirror/commands'
import { closeCompletion, completionStatus, currentCompletions, startCompletion } from '@codemirror/autocomplete'
import { describe, expect, it, vi } from 'vitest'
import { CodeEditorPanel } from '../../src/ui/code-editor.js'
import { createCodeEditorStore, type EditorScope } from '../../src/ui/state/code-editor.js'
import { AgentMarkdown } from '../../src/ui/markdown.js'
import { ScriptPreview } from '../../src/ui/script-preview.js'
import { CodeEditingContext, useStableCodeEditing } from '../../src/ui/code-editing-context.js'

const scope: EditorScope = { key: 's', owner: { sessionId: 's' }, sessionId: 's', kind: 'native', label: '本机' }
// jsdom has no text layout. Real geometry is exercised by the Electron tests.
Object.defineProperties(Range.prototype, {
  getClientRects: { configurable: true, value: () => [] },
  getBoundingClientRect: { configurable: true, value: () => new DOMRect() },
})
Object.defineProperties(HTMLDialogElement.prototype, {
  showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
  close: { configurable: true, value(this: HTMLDialogElement) { this.open = false } },
})
function setup() {
  const run = vi.fn(async () => ({ cellId: 'cell-1' }))
  const save = vi.fn(async () => ({ path: '/workspace/analysis.py', version: 'v1', bytes: 8 }))
  const store = createCodeEditorStore({ read: vi.fn(), run, save })
  const id = store.openSource(scope, 'source', 'x = 1\nprint(x)', 'python')
  return { store, id, run, save }
}

describe('reviewed revisions in the existing editor', () => {
  it('selection handoff keeps this script connected for subsequent plain chat messages', () => {
    const { store, id } = setup()
    render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={() => {}} onAsk={() => {}} />)
    act(() => store.setSelection(id, { from: 6, to: 14, text: 'print(x)' }))
    fireEvent.click(screen.getByRole('button', { name: /^带入对话$/ }))
    expect(store.linkedScript('s')?.document.id).toBe(id)
    expect(screen.queryByRole('button', { name: /^关联当前会话$/ })).toBeNull()
  })

  it('places the script connection controls inside the side editor', () => {
    const { store } = setup()
    const { container } = render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={() => {}} scriptContext={<div data-testid="script-context">link controls</div>} />)
    expect(container.querySelector('.code-editor-panel [data-testid="script-context"]')).toBeTruthy()
  })

  it('reviews the current saved path when a draft receives its first filename while AI is replying', async () => {
    const { store, id } = setup()
    store.setSelection(id, { from: 6, to: 14, text: 'print(x)' })
    const request = store.prepareEdit(id, 'before-saving.py')
    // A first save assigns this same document its canonical filesystem identity.
    await store.save(id, 'analysis.py')
    render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={() => {}} />)
    act(() => store.reviewEdit(request.id, 's', 'x = 1\nprint(x + 1)', 'python'))
    expect(screen.getByRole('dialog', { name: /^审阅脚本修改$/ }).textContent).toContain('修改目标：/workspace/analysis.py')
    expect(store.$editRequests.get()[0]?.label).toBe('before-saving.py')
    expect(store.current('s')?.id).toBe(id)
  })

  it('reviews an AI revision then applies one undoable edit to the original named draft', async () => {
    const { store, id, save, run } = setup()
    await store.save(id, 'analysis.py')
    render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={() => {}} onAsk={() => {}} />)
    const view = EditorView.findFromDOM(screen.getByRole('textbox', { name: '脚本代码编辑器' }))!
    act(() => {
      view.dispatch({ changes: { from: 4, to: 5, insert: '2' } })
      view.dispatch({ selection: { anchor: 6, head: 14 } })
    })
    const before = store.$documents.get()[id]!
    const request = store.prepareEdit(id, 'analysis.py')
    act(() => store.reviewEdit(request.id, 's', 'x = 2\nprint(x + 1)\n', 'python'))
    expect(screen.getByRole('dialog', { name: /^审阅脚本修改$/ })).toBeTruthy()
    expect(store.$documents.get()[id]?.text).toBe(before.text)
    fireEvent.click(screen.getByRole('button', { name: /^应用到原脚本$/ }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(store.$documents.get()[id]).toMatchObject({ path: '/workspace/analysis.py', version: 'v1', savedText: 'x = 1\nprint(x)', text: 'x = 2\nprint(x + 1)' })
    expect(store.current('s')?.id).toBe(id)
    expect(Object.keys(store.$documents.get())).toEqual([id])
    expect(save).toHaveBeenCalledTimes(1); expect(run).not.toHaveBeenCalled()
    expect(EditorView.findFromDOM(screen.getByRole('textbox', { name: '脚本代码编辑器' }))).toBe(view)
    act(() => { undo(view) })
    expect(store.$documents.get()[id]?.text).toBe(before.text)
    act(() => { undo(view) })
    expect(store.$documents.get()[id]?.text).toBe('x = 1\nprint(x)')
  })

  it('blocks applying a reply when the original draft changes while its diff is open', () => {
    const { store, id } = setup()
    store.setSelection(id, { from: 6, to: 14, text: 'print(x)' })
    const request = store.prepareEdit(id, 'analysis.py')
    render(<CodeEditorPanel store={store} scopeKey="s" cells={[]} onClose={() => {}} />)
    act(() => store.reviewEdit(request.id, 's', 'x = 1\nprint(x + 2)', 'python'))
    const view = EditorView.findFromDOM(screen.getByRole('textbox', { name: '脚本代码编辑器' }))!
    act(() => view.dispatch({ changes: { from: 4, to: 5, insert: '3' } }))
    expect(screen.getByRole('button', { name: /^应用到原脚本$/ }).hasAttribute('disabled')).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: /^应用到原脚本$/ }))
    expect(store.$documents.get()[id]?.text).toBe('x = 3\nprint(x)')
  })

  it.each([['R', 'r'], ['Python', 'python'], ['PYTHON', 'python']])('keeps the review action for a real-model %s code fence', async (fenceLanguage, language) => {
    const reviewCode = vi.fn()
    render(<CodeEditingContext.Provider value={{ openCode: vi.fn(), openFile: vi.fn(), editReply: () => ({ status: 'pending', requestId: 'case-edit' }), reviewCode }}><AgentMarkdown streaming={false} sourceId="case-reply" text={'```' + fenceLanguage + '\nprint(42)\n```'} /></CodeEditingContext.Provider>)
    fireEvent.click(await screen.findByRole('button', { name: /^查看差异$/ }))
    expect(reviewCode).toHaveBeenCalledWith({ requestId: 'case-edit', code: 'print(42)\n', language })
  })

  it('routes linked replies into diff review and keeps applied or expired replies out of new drafts', async () => {
    const openCode = vi.fn(), reviewCode = vi.fn(), returnToScript = vi.fn()
    const actions = { openCode, openFile: vi.fn(), editReply: () => ({ status: 'pending' as const, requestId: 'edit-1' }), reviewCode, returnToScript }
    const panel = render(<CodeEditingContext.Provider value={actions}><AgentMarkdown streaming={false} sourceId="reply-1" text={'```r\nprint(p)\n```'} /></CodeEditingContext.Provider>)
    fireEvent.click(await screen.findByRole('button', { name: /^查看差异$/ }))
    expect(reviewCode).toHaveBeenCalledWith({ requestId: 'edit-1', code: 'print(p)\n', language: 'r' })
    expect(openCode).not.toHaveBeenCalled()
    panel.rerender(<CodeEditingContext.Provider value={{ ...actions, editReply: () => ({ status: 'applied', requestId: 'edit-1' }) }}><AgentMarkdown streaming={false} sourceId="reply-1" text={'```r\nprint(p)\n```'} /></CodeEditingContext.Provider>)
    fireEvent.click(await screen.findByRole('button', { name: /^回到原脚本$/ }))
    expect(returnToScript).toHaveBeenCalledWith('edit-1')
    panel.rerender(<CodeEditingContext.Provider value={{ ...actions, editReply: () => ({ status: 'expired' }) }}><AgentMarkdown streaming={false} sourceId="reply-1" text={'```r\nprint(p)\n```'} /></CodeEditingContext.Provider>)
    expect((await screen.findByRole('button', { name: /^修改请求已失效$/ })).hasAttribute('disabled')).toBe(true)
    expect(openCode).not.toHaveBeenCalled()
  })

  it('opens complete conversation code with stable source identity but disables partial streaming code', async () => {
    const openCode = vi.fn(), actions = { openCode, openFile: vi.fn() }
    const view = render(<CodeEditingContext.Provider value={actions}><AgentMarkdown text={'```python\nprint(42)\n```'} streaming={false} /></CodeEditingContext.Provider>)
    fireEvent.click(await screen.findByRole('button', { name: '在旁边编辑' }))
    expect(openCode).toHaveBeenCalledWith(expect.objectContaining({ code: 'print(42)\n', language: 'python', source: expect.any(String) }))
    view.rerender(<CodeEditingContext.Provider value={actions}><AgentMarkdown text={'```python\nprint('} streaming /></CodeEditingContext.Provider>)
    expect(screen.getByRole('button', { name: '在旁边编辑' }).hasAttribute('disabled')).toBe(true)
  })


})

it('updates a cached code reply after apply and eviction while owner actions stay stable', async () => {
 const {store,id}=setup()
 store.setSelection(id,{from:6,to:14,text:'print(x)'})
 const request=store.prepareEdit(id,'analysis.py')
 const items:TranscriptItem[]=[{type:'turn',id:'u',who:'user',text:request.prompt,final:true},{type:'turn',id:'r',who:'agent',text:'```python\nprint(2)\n```',final:true}]
 let provided:unknown
 function Host(){
  const actions=useStableCodeEditing({openCode:()=>{},openFile:()=>{},editStatus:store.$editStatus,editReply:reply=>{
   const pending=scriptEditForReply(store.$editRequests.get(),items,'s',reply)
   if(pending)return {status:'pending',requestId:pending.id}
   const applied=scriptEditForReply(store.$appliedEdits.get(),items,'s',reply)
   return applied?{status:'applied',requestId:applied.id}:scriptEditReplyHasContext(items,reply)?{status:'expired'}:undefined
  }},'s')
  provided=actions
  return <CodeEditingContext.Provider value={actions}><AgentMarkdown streaming={false} sourceId="r" text={items[1]!.type==='turn'?items[1]!.text:''}/></CodeEditingContext.Provider>
 }
 render(<Host/>);const stable=provided
 await screen.findByRole('button',{name:'查看差异'})
 act(()=>{store.reviewEdit(request.id,'s','print(2)','python');store.applyEdit(request.id,'s','print(2)','document',(_before,after)=>store.edit(id,after))})
 await screen.findByRole('button',{name:'回到原脚本'});expect(provided).toBe(stable)
 act(()=>{store.$appliedEdits.set([])})
 expect((await screen.findByRole('button',{name:'修改请求已失效'})).hasAttribute('disabled')).toBe(true)
 expect(provided).toBe(stable)
})
