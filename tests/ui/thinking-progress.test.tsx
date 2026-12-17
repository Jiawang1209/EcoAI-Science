import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { ConversationView, ThinkingBlock, TranscriptRow } from "../../src/ui/views.js"
import { resetAllState } from "../../src/ui/state/index.js"
import { $workStepMode } from "../../src/ui/state/work-steps.js"
import { setLang } from "../../src/ui/i18n/index.js"
import { $selectionQuotes, requestSelectionQuoteSource } from "../../src/ui/state/selection-quotes.js"
import type { SelectionQuote } from "../../src/protocol/selection-quotes.js"
import { SessionSnapshotSchema, type TranscriptItem } from "../../src/protocol/events.js"
import { SessionTranscripts } from "../../src/workbench/events.js"

const originalScrollIntoView=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'scrollIntoView')
afterEach(() => {
  cleanup(); vi.restoreAllMocks(); window.getSelection()?.removeAllRanges()
  if(originalScrollIntoView)Object.defineProperty(HTMLElement.prototype,'scrollIntoView',originalScrollIntoView)
  else delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
})
beforeEach(() => { resetAllState(); $workStepMode.set("simple"); setLang("zh") })

describe("思考段落摘要组件", () => {
  it('locates a real selected thought after host absorption without guessing an identical later thought or another session', async()=>{
    const hub=new SessionTranscripts({terminalMaxChars:1000})
    hub.track('quoted-absorption','native');hub.userTurn('quoted-absorption','检查项目')
    hub.ingest('quoted-absorption',{kind:'thinking',sessionId:'quoted-absorption',delta:'相同的检查原文'})
    const session={sessionId:'quoted-absorption',projectId:'p1',agentId:'agent',kind:'native' as const,pinned:false,sortOrder:0,state:'alive' as const,createdAt:'2026-12-05T00:00:00Z'}
    const frame=()=> <><ConversationView session={session} items={[...hub.peekItems(session.sessionId)]} onSend={()=>{}} /><ConversationView session={{...session,sessionId:'other'}} items={[{type:'turn',id:'a2',who:'agent',text:'',thinking:'相同的检查原文',final:true}]} onSend={()=>{}} /></>
    const {container,rerender}=render(frame())
    const conversation=()=>container.querySelector('.conversation')!
    fireEvent.click(conversation().querySelector('.response-phase-head')!)
    fireEvent.click(conversation().querySelector('.response-thought summary')!)
    const original=conversation().querySelector('.response-thought-text')!,range=document.createRange()
    range.selectNodeContents(original)
    range.getBoundingClientRect=()=>({left:10,top:100,width:80,height:20,right:90,bottom:120,x:10,y:100,toJSON(){}})
    window.getSelection()!.addRange(range);fireEvent.mouseUp(original)
    fireEvent.click(screen.getByRole('button',{name:'添加到对话'}))
    const quote=$selectionQuotes.get()[session.sessionId]![0]!
    if (quote.source.kind !== 'conversation') throw new Error('Expected a conversation quote')
    const sourceId = quote.source.itemId
    expect(sourceId).toBe('a2')
    window.getSelection()!.removeAllRanges()
    hub.ingest(session.sessionId,{kind:'tool_start',sessionId:session.sessionId,toolCallId:'check',toolName:'bash',input:{command:'pwd'}})
    hub.ingest(session.sessionId,{kind:'tool_end',sessionId:session.sessionId,toolCallId:'check',toolName:'bash',isError:false,text:'ok',truncated:false,bytes:2})
    hub.ingest(session.sessionId,{kind:'turn_end',sessionId:session.sessionId})
    hub.ingest(session.sessionId,{kind:'thinking',sessionId:session.sessionId,delta:'相同的检查原文'})
    rerender(frame())
    const current=hub.peekItems(session.sessionId).find(x=>x.type==='turn'&&x.who==='agent')!
    expect(current.id).not.toBe(sourceId)
    fireEvent.click(conversation().querySelector('.response-phase-head')!)
    const scroll=vi.fn()
    Object.defineProperty(HTMLElement.prototype,'scrollIntoView',{configurable:true,value:scroll})
    act(()=>requestSelectionQuoteSource(quote))
    await waitFor(()=>expect(conversation().querySelector('.response-thought')?.getAttribute('data-search-hit')).toBe('true'))
    const thoughts=conversation().querySelectorAll<HTMLDetailsElement>('.response-thought')
    expect(thoughts[0]?.open).toBe(true)
    expect(thoughts[0]?.dataset.sourceTurnId).toBe(sourceId)
    expect(thoughts[1]?.dataset.searchHit).toBeUndefined()
    expect(scroll.mock.instances).toContain(thoughts[0])
    expect(container.querySelectorAll('.conversation')[1]?.querySelector('.response-process-head')?.getAttribute('aria-expanded')).toBe('false')
    expect(container.querySelectorAll('.conversation')[1]?.querySelector('[data-search-hit]')).toBeNull()
  })
  it('locates an absorbed origin after restored snapshot and trimmed tool anchor outside the render budget',async()=>{
    const hub=new SessionTranscripts({terminalMaxChars:1000});hub.track('restored-source','native');hub.userTurn('restored-source','问题')
    hub.ingest('restored-source',{kind:'thinking',sessionId:'restored-source',delta:'恢复前的原文'})
    const sourceId=hub.peekItems('restored-source').find(x=>x.type==='turn'&&x.who==='agent')!.id
    hub.ingest('restored-source',{kind:'tool_start',sessionId:'restored-source',toolCallId:'trimmed-tool',toolName:'bash',input:{}})
    hub.ingest('restored-source',{kind:'turn_end',sessionId:'restored-source'})
    hub.ingest('restored-source',{kind:'thinking',sessionId:'restored-source',delta:'恢复后的原文'})
    hub.ingest('restored-source',{kind:'output',sessionId:'restored-source',data:'答案'})
    hub.ingest('restored-source',{kind:'turn_end',sessionId:'restored-source'})
    for(let i=0;i<25;i++){hub.userTurn('restored-source',`后续问题${i}`);hub.ingest('restored-source',{kind:'output',sessionId:'restored-source',data:`后续回答${i}`});hub.ingest('restored-source',{kind:'turn_end',sessionId:'restored-source'})}
    const restored=new SessionTranscripts({terminalMaxChars:1000});restored.track('restored-source','native')
    restored.restore('restored-source',SessionSnapshotSchema.parse(JSON.parse(JSON.stringify(hub.subscribe('restored-source')))).items.filter(x=>x.id!=='trimmed-tool'))
    const session={sessionId:'restored-source',projectId:'p1',agentId:'agent',kind:'native' as const,pinned:false,sortOrder:0,state:'alive' as const,createdAt:'2026-12-05T00:00:00Z'}
    const {container}=render(<ConversationView session={session} items={[...restored.peekItems(session.sessionId)]} onSend={()=>{}} />)
    expect(container.querySelector('.response-thought')).toBeNull()
    const quote:SelectionQuote={id:'00000000-0000-4000-8000-000000000001',text:'恢复前的原文',source:{kind:'conversation',sessionId:session.sessionId,itemId:sourceId,label:'思考片段'}}
    act(()=>requestSelectionQuoteSource(quote))
    await waitFor(()=>expect(container.querySelector('.response-thought[data-search-hit="true"]')?.textContent).toContain(quote.text))
    expect(container.querySelector<HTMLDetailsElement>('.response-thought[data-search-hit="true"]')?.open).toBe(true)
  })
  it('reports an unavailable source after truncation instead of jumping to a new owner with identical text',async()=>{
    const hub=new SessionTranscripts({terminalMaxChars:1000});hub.track('trim-source','native');hub.userTurn('trim-source','原问题')
    hub.ingest('trim-source',{kind:'thinking',sessionId:'trim-source',delta:'重复原文'})
    const old=hub.peekItems('trim-source').find(x=>x.type==='turn'&&x.who==='agent')!.id
    const user=hub.peekItems('trim-source')[0]!.id
    hub.ingest('trim-source',{kind:'turn_end',sessionId:'trim-source'})
    expect(hub.truncateAt('trim-source',user)).toBe(true)
    hub.userTurn('trim-source','新问题');hub.ingest('trim-source',{kind:'thinking',sessionId:'trim-source',delta:'重复原文'})
    const session={sessionId:'trim-source',projectId:'p1',agentId:'agent',kind:'native' as const,pinned:false,sortOrder:0,state:'alive' as const,createdAt:'2026-12-05T00:00:00Z'}
    const {container}=render(<ConversationView session={session} items={[...hub.peekItems(session.sessionId)]} onSend={()=>{}} />)
    act(()=>requestSelectionQuoteSource({id:'00000000-0000-4000-8000-000000000001',text:'重复原文',source:{kind:'conversation',sessionId:session.sessionId,itemId:old,label:'思考片段'}}))
    await waitFor(()=>expect(screen.getByText(/无法定位这段引用，原内容可能已不在当前记录中/)).toBeTruthy())
    expect(container.querySelector('[data-search-hit="true"]')).toBeNull()
    expect(container.querySelector('.response-phase-head')?.getAttribute('aria-expanded')).toBe('false')
  })
  it.each(['fragments','holders'] as const)('does not guess between ambiguous identical %s carrying one source identity',async(ambiguity)=>{
    const session={sessionId:'ambiguous-source',projectId:'p1',agentId:'agent',kind:'native' as const,pinned:false,sortOrder:0,state:'alive' as const,createdAt:'2026-12-05T00:00:00Z'}
    const thought:TranscriptItem={type:'turn',id:'a',who:'agent',text:'',thinking:'重复原文重复原文',final:true,thinkingSegments:[{text:'重复原文',sourceTurnId:'a'},{text:'重复原文',sourceTurnId:'a'}]}
    const items:TranscriptItem[]=ambiguity==='fragments'?[thought]:[thought,{...thought,id:'b',text:'另一回答'}]
    const {container}=render(<ConversationView session={session} items={items} onSend={()=>{}} />)
    act(()=>requestSelectionQuoteSource({id:'00000000-0000-4000-8000-000000000001',text:'重复原文',source:{kind:'conversation',sessionId:session.sessionId,itemId:'a',label:'思考片段'}}))
    await waitFor(()=>expect(screen.getByText(/无法定位这段引用，原内容可能已不在当前记录中/)).toBeTruthy())
    expect(container.querySelector('[data-search-hit="true"]')).toBeNull()
  })
  it('keeps expanded thinking through actual host absorption, without opening the next response or another session',()=>{
    const hub=new SessionTranscripts({terminalMaxChars:1000})
    hub.track('absorption','native');hub.userTurn('absorption','检查项目')
    hub.ingest('absorption',{kind:'thinking',sessionId:'absorption',delta:'检查目录'})
    const session={sessionId:'absorption',projectId:'p1',agentId:'agent',kind:'native' as const,pinned:false,sortOrder:0,state:'alive' as const,createdAt:'2026-12-05T00:00:00Z'}
    const frame=()=> <ConversationView session={session} items={[...hub.peekItems('absorption')]} onSend={()=>{}} />
    const {container,rerender}=render(frame())
    fireEvent.click(container.querySelector('.response-phase-head')!)
    fireEvent.click(container.querySelector('.response-thought summary')!)
    const original=hub.peekItems('absorption').find(x=>x.type==='turn'&&x.who==='agent')?.id
    hub.ingest('absorption',{kind:'tool_start',sessionId:'absorption',toolCallId:'check',toolName:'bash',input:{command:'pwd'}})
    hub.ingest('absorption',{kind:'tool_end',sessionId:'absorption',toolCallId:'check',toolName:'bash',isError:false,text:'ok',truncated:false,bytes:2})
    hub.ingest('absorption',{kind:'turn_end',sessionId:'absorption'})
    rerender(frame())
    expect(container.querySelector<HTMLDetailsElement>('.response-thought')?.open,'visible original remains open across a tool result').toBe(true)
    hub.ingest('absorption',{kind:'thinking',sessionId:'absorption',delta:'核查结果'})
    rerender(frame())
    expect(hub.peekItems('absorption').find(x=>x.type==='turn'&&x.who==='agent')?.id).not.toBe(original)
    expect(container.querySelector('.response-phase-head')?.getAttribute('aria-expanded')).toBe('true')
    expect(Array.from(container.querySelectorAll('.response-thought-text')).map(x=>x.textContent).join('')).toBe('检查目录核查结果')
    expect(container.querySelector<HTMLDetailsElement>('.response-thought')?.open,'absorbed original fragment stays open under the new turn id').toBe(true)
    hub.ingest('absorption',{kind:'output',sessionId:'absorption',data:'完成'})
    hub.ingest('absorption',{kind:'turn_end',sessionId:'absorption'})
    hub.userTurn('absorption','下一轮问题')
    hub.ingest('absorption',{kind:'thinking',sessionId:'absorption',delta:'另一段答复'})
    rerender(frame())
    expect(container.querySelectorAll('.response-process')[1]?.querySelector('.response-phase-head')?.getAttribute('aria-expanded')).toBe('false')
    rerender(<ConversationView session={{...session,sessionId:'other'}} items={[{type:'turn',id:'other',who:'agent',text:'',thinking:'独立会话',final:false}]} onSend={()=>{}} />)
    expect(container.querySelector('.response-phase-head')?.getAttribute('aria-expanded')).toBe('false')
  })
  it('从发出请求起就有独立计时，思考开始后仍只有同一个计时器',()=>{
    const session={sessionId:'single-thought',projectId:'p1',agentId:'agent',kind:'native' as const,pinned:false,sortOrder:0,state:'alive' as const,createdAt:'2026-12-05T00:00:00Z'}
    const user={type:'turn' as const,id:'user',who:'user' as const,text:'检查项目',final:true,responseTiming:{startedAt:Date.now()-1000}}
    const {container,rerender}=render(<ConversationView session={session} items={[user]} onSend={()=>{}} />)
    expect(container.querySelector('.waiting')).toBeNull()
    expect(container.querySelector('.response-process-clock')?.textContent).toContain('本轮用时')
    const thought={type:'turn' as const,id:'thought',who:'agent' as const,text:'',thinking:'核查中',thinkingActive:true,final:false}
    rerender(<ConversationView session={session} items={[user,thought]} onSend={()=>{}} />)
    expect(container.querySelector('.waiting')).toBeNull()
    expect(container.querySelectorAll('.brain-circuit-icon[data-active="true"]')).toHaveLength(1)
  })
  it('正文尚未到达时显示真实思考，正文到达后停止动画并保留展开',()=>{
    const item={type:'turn' as const,id:'active-thought',who:'agent' as const,text:'',thinking:'检查内容',thinkingActive:true,final:false}
    const {container,rerender}=render(<TranscriptRow item={item} agentId="agent" />)
    expect(container.querySelector('.brain-circuit-icon')?.getAttribute('data-active')).toBe('true')
    fireEvent.click(container.querySelector('.thought-head')!)
    rerender(<TranscriptRow item={{...item,text:'检查完成',thinkingActive:false,final:true}} agentId="agent" />)
    expect(container.querySelector('.brain-circuit-icon')?.getAttribute('data-active')).toBe('false')
    expect(container.querySelector('.thought-body')?.textContent).toBe('检查内容')
  })
  it("深度思考保留流式摘要和展开原文，不显示秒数", () => {
    const 第一帧 = "第一段首行\n第一段续行\n\n第二段首行\n第二段续行\n\n正在形成的新段"
    const { container, rerender } = render(<ThinkingBlock text={第一帧} />)

    expect(screen.getByText("思考过程")).toBeTruthy()
    expect(container.querySelector('.brain-circuit-icon')?.getAttribute('data-active')).toBe('true')
    expect(container.querySelector(".thought-preview")?.textContent).toBe("第二段首行")
    expect(container.querySelector(".thought-preview")?.classList.contains("sweeping")).toBe(true)

    const 下一帧 = `${第一帧}\n更多未完成内容`
    rerender(<ThinkingBlock text={下一帧} />)
    expect(container.querySelector(".thought-preview")?.textContent).toBe("第二段首行")

    rerender(<ThinkingBlock text={下一帧} ms={2_600} />)
    expect(screen.getByText("思考过程")).toBeTruthy()
    expect(container.querySelector('.brain-circuit-icon')?.getAttribute('data-active')).toBe('false')
    expect(container.querySelector(".thought-secs")).toBeNull()
    expect(container.querySelector(".thought-preview")?.textContent).toBe("正在形成的新段")
    expect(container.querySelector(".thought-preview")?.classList.contains("sweeping")).toBe(false)

    fireEvent.click(container.querySelector(".thought-head")!)
    expect(container.querySelector(".thought-body")?.textContent).toBe(下一帧)
  })

  it("还没有完整段落时不提前显示未完成内容", () => {
    const { container } = render(<ThinkingBlock text="还在写第一段\n这一行也未完成" />)
    expect(container.querySelector(".thought-preview")).toBeNull()
  })

  it('结束但缺少时长的历史思考不会继续流光，展开状态在流式结束后保留', () => {
    const { container, rerender } = render(<ThinkingBlock text="检查范围" active />)
    fireEvent.click(container.querySelector('.thought-head')!)
    rerender(<ThinkingBlock text="检查范围与结果" active={false} />)
    expect(container.querySelector('.brain-circuit-icon')?.getAttribute('data-active')).toBe('false')
    expect(container.querySelector('.thought-body')?.textContent).toBe('检查范围与结果')
    expect(container.querySelector('.brain-circuit-brain')).toBeTruthy()
    expect(container.querySelector('.brain-circuit-wires')).toBeTruthy()
    expect(container.textContent).not.toMatch(/[🧠🤖]/u)
  })
})
