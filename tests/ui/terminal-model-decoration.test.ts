import { expect, it, vi } from 'vitest'
import { terminalModelDecorations } from '../../src/ui/terminal-model-decoration.js'

function fixture(){
  const root=document.createElement('div'), screen=document.createElement('div');screen.className='xterm-screen';root.append(screen)
  Object.defineProperties(screen,{clientWidth:{value:600},clientHeight:{value:300}})
  let parse=(_:string)=>false
  const current={type:'alternate'}, handlers:Record<string,()=>void>={}
  const listen=(key:string,fn:()=>void)=>{handlers[key]=fn;return{dispose:vi.fn()}}
  const term={element:root,cols:60,rows:30,buffer:{active:current,onBufferChange:(fn:()=>void)=>listen('buffer',fn)},
    onRender:(fn:()=>void)=>listen('render',fn),onResize:(fn:()=>void)=>listen('resize',fn),
    parser:{registerOscHandler:(_:number,fn:typeof parse)=>{parse=fn;return{dispose:vi.fn()}}}}
  const update=vi.fn(),dispose=terminalModelDecorations(term as never,update)
  return{screen,current,handlers,update,dispose,frame:(value:unknown)=>parse('dawn-model;'+JSON.stringify(value))}
}
it('keeps a stable local icon anchor and changes its model identity without recreating it',()=>{
  const f=fixture();f.frame([{id:'response:1',row:4,col:2,provider:'deepseek',model:'first'}])
  const element=f.screen.querySelector<HTMLElement>('.terminal-model-anchor')!
  expect(element).toBeTruthy();expect(element.style.left).toBe('20px');expect(element.style.top).toBe('40px')
  f.frame([{id:'response:1',row:5,col:2,provider:'openai',model:'second'}])
  expect(f.screen.querySelector('.terminal-model-anchor')).toBe(element)
  expect(f.update.mock.lastCall?.[0][0]).toMatchObject({id:'response:1',element,provider:'openai',model:'second'})
  f.frame([]);expect(f.screen.children).toHaveLength(0);expect(f.update).toHaveBeenLastCalledWith([])
  expect(element.style.width).toBe('30px');expect(element.style.height).toBe('10px')
  f.dispose()
})
it('rejects arbitrary fields and invalid geometry and clears on resize, Shell and teardown',()=>{
  const f=fixture()
  for(const value of [[{id:'a',row:-1,col:2,provider:'deepseek',model:'first'}],[{id:'a',row:30,col:2,provider:'deepseek',model:'first'}],[{id:'a',row:1,col:59,provider:'deepseek',model:'first'}],[{id:'a',row:1,col:2,provider:'deepseek',model:'first',svg:'malicious'}]])f.frame(value)
  expect(f.screen.children).toHaveLength(0)
  f.frame([{id:'a',row:1,col:2,provider:'deepseek',model:'first'}]);f.handlers.resize!();expect(f.screen.children).toHaveLength(0)
  f.frame([{id:'a',row:1,col:2,provider:'deepseek',model:'first'}]);f.current.type='normal';f.handlers.buffer!();expect(f.screen.children).toHaveLength(0)
  f.current.type='alternate';f.frame([{id:'a',row:1,col:2,provider:'deepseek',model:'first'}]);f.dispose();expect(f.screen.children).toHaveLength(0)
})

it('rejects duplicate identities, oversized payloads and noninteger geometry while accepting exact bounds',()=>{
  const f=fixture(),valid={id:'a',row:29,col:57,provider:'deepseek',model:'flash'}
  const invalid:unknown[]=[null,{},[valid,valid],Array.from({length:101},(_,i)=>({...valid,id:String(i)})),[{...valid,id:'x'.repeat(81)}],[{...valid,provider:'x'.repeat(101)}],[{...valid,model:'x'.repeat(201)}],[{...valid,col:1.5}],[{...valid,row:NaN}],[{...valid,model:42}],[{...valid,url:'https://invalid.example/icon.svg'}]]
  for(const value of invalid)f.frame(value)
  expect(f.screen.children).toHaveLength(0)
  f.frame([valid]);expect(f.screen.children).toHaveLength(1)
  f.current.type='normal';f.frame([valid]);expect(f.screen.children).toHaveLength(0)
  f.current.type='alternate';f.dispose();f.frame([valid]);expect(f.screen.children).toHaveLength(0)
})
