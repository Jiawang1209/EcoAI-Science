import { afterEach, expect, it } from 'vitest'
import { EditorView } from '@codemirror/view'
import { history, undo } from '@codemirror/commands'
import { exactWholeDocumentInput } from '../../src/ui/code-editor-extensions.js'

let view: EditorView | undefined
let parent: HTMLElement | undefined
afterEach(()=>{view?.destroy();parent?.remove()})
it('undoes one continuous word entered over the entire multiline source in one step',()=>{
 const original='if True:\n    print("original")'
 parent=document.createElement('div');document.body.append(parent)
 view=new EditorView({doc:original,parent,extensions:[history(),exactWholeDocumentInput]})
 view.dispatch({selection:{anchor:0,head:view.state.doc.length}})
 view.contentDOM.dispatchEvent(new InputEvent('beforeinput',{inputType:'insertText',data:'p',bubbles:true,cancelable:true}))
 expect(view.state.sliceDoc()).toBe('p')
 view.dispatch({changes:{from:1,insert:'rint'},selection:{anchor:5},userEvent:'input.type'})
 expect(view.state.sliceDoc()).toBe('print')
 expect(undo(view)).toBe(true)
 expect(view.state.sliceDoc()).toBe(original)
})
