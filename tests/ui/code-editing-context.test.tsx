import { memo, useContext, type ContextType } from 'react'
import { render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { CodeEditingContext, useStableCodeEditing } from '../../src/ui/code-editing-context.js'

type Actions=NonNullable<ContextType<typeof CodeEditingContext>>
describe('editor action ownership and context invalidation',()=>{
 it('does not repaint consumers on same-owner callback refresh and still invokes the current handler',()=>{
  let paints=0, observed:Actions|undefined
  const Probe=memo(()=>{paints++;observed=useContext(CodeEditingContext);return null})
  function Host({actions}:{actions:Actions}) {return <CodeEditingContext.Provider value={useStableCodeEditing(actions,'session-a')}><Probe/></CodeEditingContext.Provider>}
  const first={openCode:vi.fn(),openFile:vi.fn()},second={openCode:vi.fn(),openFile:vi.fn()}
  const view=render(<Host actions={first}/>),before=observed
  view.rerender(<Host actions={second}/>)
  expect(observed).toBe(before);expect(paints).toBe(1)
  observed!.openFile('current.py')
  expect(second.openFile).toHaveBeenCalledWith('current.py');expect(first.openFile).not.toHaveBeenCalled()
 })
 it('invalidates ownership on scope change and rejects an action retained by a previous owner',()=>{
  let observed:Actions|undefined
  function Probe(){observed=useContext(CodeEditingContext);return null}
  function Host({scope,actions}:{scope:string|undefined;actions:Actions|undefined}) {return <CodeEditingContext.Provider value={useStableCodeEditing(actions,scope)}><Probe/></CodeEditingContext.Provider>}
  const first={openCode:vi.fn(),openFile:vi.fn()},second={openCode:vi.fn(),openFile:vi.fn()}
  const view=render(<Host scope="a" actions={first}/>),old=observed!
  view.rerender(<Host scope="b" actions={second}/>)
  expect(observed).not.toBe(old)
  old.openFile('stale.py');expect(first.openFile).not.toHaveBeenCalled();expect(second.openFile).not.toHaveBeenCalled()
  const current=observed!;current.openFile('current.py');expect(second.openFile).toHaveBeenCalledWith('current.py')
  view.rerender(<Host scope={undefined} actions={undefined}/>)
  expect(observed).toBeUndefined();current.openFile('after-close.py');expect(second.openFile).toHaveBeenCalledTimes(1)
 })
})

it('forwards review actions to the current owner and rejects stale review callbacks',()=>{
 let actions:Actions|undefined
 function Probe(){actions=useContext(CodeEditingContext);return null}
 function Host({scope,callbacks}:{scope:string;callbacks:Actions}){return <CodeEditingContext.Provider value={useStableCodeEditing(callbacks,scope)}><Probe/></CodeEditingContext.Provider>}
 const first={openCode:vi.fn(),openFile:vi.fn(),editReply:vi.fn(()=>({status:'pending' as const,requestId:'a'})),reviewCode:vi.fn(),returnToScript:vi.fn()}
 const second={...first,editReply:vi.fn(()=>({status:'applied' as const,requestId:'b'})),reviewCode:vi.fn(),returnToScript:vi.fn()}
 const view=render(<Host scope="a" callbacks={first}/>),old=actions!
 view.rerender(<Host scope="a" callbacks={second}/>)
 expect(actions).toBe(old);expect(old.editReply?.('r')).toEqual({status:'applied',requestId:'b'})
 old.reviewCode?.({requestId:'b',code:'print(2)',language:'python'});expect(second.reviewCode).toHaveBeenCalledOnce()
 view.rerender(<Host scope="b" callbacks={first}/>)
 expect(old.editReply?.('r')).toBeUndefined();old.returnToScript?.('b');expect(second.returnToScript).not.toHaveBeenCalled()
})
