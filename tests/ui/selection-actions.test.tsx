import {afterEach,expect,it,vi} from 'vitest'
import {cleanup,fireEvent,render,screen} from '@testing-library/react'
import {createRef,useRef,useState} from 'react'
import {TerminalFindBar} from '../../src/ui/terminal-find.js'
import {SelectionActions} from '../../src/ui/selection-actions.js'
afterEach(()=>{cleanup();window.getSelection()?.removeAllRanges()})
it('offers both actions for selected transcript text without submitting or clearing selection',()=>{
  const root=createRef<HTMLDivElement>(),add=vi.fn(),side=vi.fn()
  const {container}=render(<div ref={root}><div className="turn" data-turn-id="a">可引用的回答</div><SelectionActions root={root} sessionId="s" onAdd={add} onSideAsk={side}/></div>)
  const text=container.querySelector('.turn')!,range=document.createRange();range.selectNodeContents(text)
  range.getBoundingClientRect=()=>({left:10,top:100,width:80,height:20,right:90,bottom:120,x:10,y:100,toJSON(){}})
  window.getSelection()!.addRange(range);fireEvent.mouseUp(text)
  const button=screen.getByRole('button',{name:'添加到对话'})
  fireEvent.mouseDown(button);fireEvent.click(button)
  expect(add).toHaveBeenCalledWith(expect.objectContaining({text:'可引用的回答',source:expect.objectContaining({sessionId:'s',itemId:'a'})}))
  expect(side).not.toHaveBeenCalled()
})
it('ignores editable fields and dismisses the explicit terminal selection on Escape',()=>{
  const root=createRef<HTMLDivElement>()
  const {rerender}=render(<div ref={root}><textarea defaultValue="草稿"/><SelectionActions root={root} sessionId="s" onAdd={()=>{}}/></div>)
  fireEvent.mouseUp(screen.getByRole('textbox'));expect(screen.queryByRole('toolbar')).toBeNull()
  rerender(<div ref={root}><SelectionActions root={root} selection={{text:'终端输出',source:{kind:'terminal',terminalId:'t',label:'终端输出'},rect:{left:10,top:100,width:80,height:20}}} onAdd={()=>{}} onSideAsk={()=>{}}/></div>)
  expect(screen.getByRole('toolbar')).toBeTruthy();fireEvent.keyDown(document,{key:'Escape'});expect(screen.queryByRole('toolbar')).toBeNull()
})

it('lets the focused terminal search close with one Escape while a terminal selection toolbar is open',()=>{
  const leaked=vi.fn()
  function SearchWithSelection(){
    const root=useRef<HTMLDivElement>(null),[open,setOpen]=useState(true)
    return <div ref={root} onKeyDown={leaked}>
      {open?<TerminalFindBar text="NO_RESULTS" result={{resultIndex:-1,resultCount:0}} onQuery={()=>{}} onNavigate={()=>{}} onClose={()=>setOpen(false)}/>:null}
      <SelectionActions root={root} selection={{text:'NORMAL_SEARCH_ROW_A',source:{kind:'terminal',terminalId:'t',label:'output'},rect:{left:10,top:100,width:80,height:20}}} onAdd={()=>{}}/>
    </div>
  }
  render(<SearchWithSelection/>)
  const query=screen.getByRole('textbox')
  expect(screen.getByRole('toolbar')).toBeTruthy()
  fireEvent.keyDown(query,{key:'Escape',code:'Escape',keyCode:27,isComposing:false})
  expect(screen.queryByRole('search')).toBeNull()
  expect(leaked).not.toHaveBeenCalled()
  // The underlying selection still has its original Escape dismissal.
  fireEvent.keyDown(document,{key:'Escape'})
  expect(screen.queryByRole('toolbar')).toBeNull()
})
it('still consumes selection-dismissal Escape in the PTY input before it can reach the Shell',()=>{
  const root=createRef<HTMLDivElement>(),shell=vi.fn()
  render(<div ref={root} onKeyDown={shell}><textarea className="xterm-helper-textarea"/>
    <SelectionActions root={root} selection={{text:'NORMAL_SEARCH_ROW_A',source:{kind:'terminal',terminalId:'t',label:'output'},rect:{left:10,top:100,width:80,height:20}}} onAdd={()=>{}}/>
  </div>)
  const event=new KeyboardEvent('keydown',{key:'Escape',code:'Escape',keyCode:27,bubbles:true,cancelable:true})
  fireEvent(screen.getByRole('textbox'),event)
  expect(event.defaultPrevented).toBe(true)
  expect(shell).not.toHaveBeenCalled()
  expect(screen.queryByRole('toolbar')).toBeNull()
})
