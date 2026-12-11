import {beforeEach,afterEach,expect,it,vi} from 'vitest'
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {readFileSync} from 'node:fs'
import {ConversationView} from '../../src/ui/views.js'
import {resetAllState} from '../../src/ui/state/index.js'
import {addSelectionQuote,$selectionQuotes,requestSelectionQuoteSource} from '../../src/ui/state/selection-quotes.js'
import {formatSelectionQuotes,type SelectionQuote} from '../../src/protocol/selection-quotes.js'
import type {SessionSummary} from '../../src/protocol/index.js'
import {parseBotCommand} from '../../src/ui/state/bots.js'
const session:SessionSummary={sessionId:'s',projectId:'p',agentId:'a',kind:'native',state:'alive',pinned:false,sortOrder:0,createdAt:'2026-12-05T00:00:00Z'}
const quote:SelectionQuote={id:'00000000-0000-4000-8000-000000000001',text:'原回复片段',source:{kind:'conversation',sessionId:'s',itemId:'a',label:'会话文字片段'}}
const items=[{type:'turn' as const,id:'u',who:'user' as const,text:'问题',final:true},{type:'turn' as const,id:'a',who:'agent' as const,text:'原回复片段',final:true}]
beforeEach(resetAllState);afterEach(()=>{cleanup();vi.restoreAllMocks();window.getSelection()?.removeAllRanges()})
it('keeps the draft and sends the selected text only after explicit submit',async()=>{
  addSelectionQuote('s',quote);const send=vi.fn(async()=>{})
  const {container}=render(<ConversationView session={session} items={items} onSend={send}/>)
  const input=container.querySelector('textarea')!
  fireEvent.change(input,{target:{value:'解释这部分'}})
  expect(screen.getByLabelText('待发引用').textContent).toContain('原回复片段')
  expect(send).not.toHaveBeenCalled()
  fireEvent.submit(container.querySelector('form')!)
  await waitFor(()=>expect(send).toHaveBeenCalledWith(formatSelectionQuotes([quote],'解释这部分')))
  expect($selectionQuotes.get().s).toEqual([])
})
it('restores the quote and question after failure and supports removing only the quote',async()=>{
  addSelectionQuote('s',quote)
  const {container}=render(<ConversationView session={session} items={items} onSend={async()=>{throw Error('发送失败')}}/>)
  const input=container.querySelector('textarea')!;fireEvent.change(input,{target:{value:'保留草稿'}})
  fireEvent.submit(container.querySelector('form')!)
  await waitFor(()=>expect(screen.getByLabelText('待发引用')).toBeTruthy())
  await waitFor(()=>expect(input.value).toBe('保留草稿'))
  fireEvent.click(screen.getByRole('button',{name:'移除引用 1'}))
  expect(input.value).toBe('保留草稿');expect($selectionQuotes.get().s).toEqual([])
})
it('keeps Bot routing and includes quotations in the dispatched instruction',async()=>{
  addSelectionQuote('s',quote);const send=vi.fn(async(_text:string)=>{}),echo=vi.fn()
  const {container}=render(<ConversationView session={session} items={items} onSend={send} onEcho={echo}/>)
  fireEvent.change(container.querySelector('textarea')!,{target:{value:'/bot:researcher 解释这部分'}})
  fireEvent.submit(container.querySelector('form')!)
  await waitFor(()=>expect(send).toHaveBeenCalled())
  expect(parseBotCommand(send.mock.calls[0]![0])).toEqual({botId:'researcher',instruction:formatSelectionQuotes([quote],'解释这部分')})
  expect(parseBotCommand(echo.mock.calls[0]![0])?.botId).toBe('researcher')
})
it('can locate a source message and has a readable unfocused composer border',async()=>{
  const {container}=render(<ConversationView session={session} items={items} onSend={()=>{}}/>)
  requestSelectionQuoteSource(quote)
  await waitFor(()=>expect(container.querySelector('[data-turn-id="a"]')?.getAttribute('data-search-hit')).toBe('true'))
  const css=readFileSync('src/ui/styles.css','utf8')
  expect(css).toContain('border: 1px solid color-mix(in srgb, var(--dawn-accent) 55%, var(--dawn-surface-input))')
})
it('does not repeat a completed source jump when the conversation remounts',async()=>{
  const props={session,items,onSend:()=>{}}
  const view=render(<ConversationView key="first" {...props}/>);requestSelectionQuoteSource(quote)
  await waitFor(()=>expect(view.container.querySelector('[data-turn-id="a"]')?.getAttribute('data-search-hit')).toBe('true'))
  view.rerender(<ConversationView key="return" {...props}/>)
  await new Promise(resolve=>setTimeout(resolve,50))
  expect(view.container.querySelector('[data-turn-id="a"]')?.getAttribute('data-search-hit')).not.toBe('true')
  requestSelectionQuoteSource(quote)
  await waitFor(()=>expect(view.container.querySelector('[data-turn-id="a"]')?.getAttribute('data-search-hit')).toBe('true'))
})

it('opens the source tool detail again after its row was collapsed',async()=>{
  const {container}=render(<ConversationView session={session} items={[items[0]!,{type:'tool',id:'t',name:'bash',input:{command:'pwd'},status:'ok',result:'SOURCE_OUTPUT'},items[1]!]} onSend={()=>{}}/>)
  requestSelectionQuoteSource({...quote,text:'SOURCE_OUTPUT',source:{...quote.source,itemId:'t',label:'执行步骤片段'}})
  await waitFor(()=>expect(container.querySelector('.tool.open')?.textContent).toContain('SOURCE_OUTPUT'))
})

it.each([
  {name:'paragraphs',markdown:'第一段原文。\n\n第二段原文。',selected:'第一段原文。\n\n第二段原文。',selector:'p',count:2},
  {name:'list items',markdown:'- 第一项原文\n- 第二项原文',selected:'第一项原文\n第二项原文',selector:'li',count:2},
  {name:'line breaks',markdown:'前半行  \n后半行',selected:'前半行\n后半行',selector:'br',count:1},
])('locates the unique original item for a $name selection with layout newlines',async({name,markdown,selected,selector,count})=>{
  const {container}=render(<ConversationView session={session} items={[items[0]!,{...items[1]!,text:markdown},{...items[1]!,id:'same-text-other-owner',text:markdown}]} onSend={()=>{}}/>)
  const original=container.querySelector('[data-turn-id="a"] .md')!
  expect(original.querySelectorAll(selector)).toHaveLength(count)
  // jsdom does not implement layout-aware Selection.toString(). Keep the real Markdown DOM
  // and Range, and supply only the Chromium selection string containing block/line breaks.
  expect(original.textContent?.includes(selected)).toBe(name!=='paragraphs')
  const range=document.createRange();range.selectNodeContents(original)
  range.getBoundingClientRect=()=>({left:10,top:100,width:80,height:20,right:90,bottom:120,x:10,y:100,toJSON(){}})
  const selection=window.getSelection()!;selection.addRange(range)
  vi.spyOn(selection,'toString').mockReturnValue(selected)
  fireEvent.mouseUp(original)
  fireEvent.click(screen.getByRole('button',{name:'添加到对话'}))
  expect($selectionQuotes.get().s?.[0]).toMatchObject({text:selected,source:{sessionId:'s',itemId:'a'}})
  selection.removeAllRanges()
  fireEvent.click(screen.getByRole('button',{name:'查看引用来源 1'}))
  await waitFor(()=>expect(container.querySelector('[data-turn-id="a"]')?.getAttribute('data-search-hit')).toBe('true'))
  expect(container.querySelector('[data-turn-id="same-text-other-owner"]')?.getAttribute('data-search-hit')).not.toBe('true')
  expect(screen.queryByText(/无法定位这段引用/)).toBeNull()
})
