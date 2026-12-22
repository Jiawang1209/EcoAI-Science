import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ConversationView, EmptyConversation, type 图片来源 } from '../../src/ui/views.js'
import { setDraft } from '../../src/ui/state/view.js'
import type { SessionSummary } from '../../src/protocol/index.js'

const session: SessionSummary = { sessionId: 'recovery-A', projectId: 'p', agentId: 'ds-chat', kind: 'native', pinned: false, sortOrder: 0, state: 'alive', createdAt: '2026-11-16' }
const plan = [{ id: 'dawn.plan', name: '先出方案', category: 'plan', kind: 'boolean' as const, current: '', options: [] }]
function deferred() {
  let reject!: (error: Error) => void
  const promise = new Promise<void>((_resolve, fail) => { reject = fail })
  return { promise, reject }
}
const box = () => screen.getByPlaceholderText(/输入问题/) as HTMLTextAreaElement
async function submit(text: string) {
  fireEvent.change(box(), { target: { value: text } })
  await act(async () => { fireEvent.keyDown(box(), { key: 'Enter' }) })
}
async function attach(name: string, type: string) {
  const file = new File(['data'], name, { type })
  await act(async () => { fireEvent.paste(box(), { clipboardData: { files: [file], items: [{ kind: 'file', type, getAsFile: () => file }], getData: () => '' } }) })
}
const images = () => [...document.querySelectorAll('.attached-one button[aria-label^="不发这张"]')].map(node => node.getAttribute('aria-label'))
afterEach(() => { cleanup(); delete window.dawn })

describe('late composer failures preserve newer drafts', () => {
  it.each(['send', 'compact', 'plan'] as const)('%s restores before newer input without losing pasted reference guards', async mode => {
    const pending = deferred()
    const action = () => pending.promise
    const original = mode === 'send' ? 'first @\u2060data.csv' : mode === 'compact' ? '/compact keep X' : '/plan'
    render(<ConversationView session={session} items={[]} onSend={mode === 'send' ? action : () => {}}
      {...(mode === 'compact' ? { onCompact: action } : mode === 'plan' ? { onSetPlan: action, 会话开关们: plan } : {})} />)
    await submit(original)
    fireEvent.change(box(), { target: { value: 'new unsent draft' } })
    await act(async () => { pending.reject(new Error('late failure')) })
    expect(box().value).toBe(`${original}\n\nnew unsent draft`)
    expect(screen.getByText(/late failure/)).toBeTruthy()
    expect(screen.queryByText('正在等模型回话')).toBeNull()
  })

  it('a failed older send leaves a newer pending send visible, and the final failure clears its own waiting marker',async()=>{
    const first=deferred(),second=deferred();let count=0
    render(<ConversationView session={session} items={[]} onSend={()=>++count===1?first.promise:second.promise}/>)
    await submit('first');await submit('second')
    await act(async()=>{first.reject(new Error('first failure'))})
    expect(screen.getByText('正在等模型回话')).toBeTruthy()
    await act(async()=>{second.reject(new Error('second failure'))})
    expect(screen.queryByText('正在等模型回话')).toBeNull()
  })

  it.each(['send', 'compact', 'plan', 'welcome'] as const)('%s waits for active composition before restoring failed text', async mode => {
    const pending = deferred()
    const action = () => pending.promise
    const original = mode === 'compact' ? '/compact keep X' : mode === 'plan' ? '/plan' : 'first request'
    render(mode === 'welcome'
      ? <EmptyConversation agents={['ds-chat']} onStart={action} onOpenSettings={() => {}} />
      : <ConversationView session={session} items={[]} onSend={mode === 'send' ? action : () => {}}
          {...(mode === 'compact' ? { onCompact: action } : mode === 'plan' ? { onSetPlan: action, 会话开关们: plan } : {})} />)
    await submit(original)
    fireEvent.compositionStart(box())
    fireEvent.change(box(), { target: { value: 'zhong' } })
    await act(async () => { pending.reject(new Error('late failure')) })
    expect(box().value).toBe('zhong')
    box().value = '中文'
    fireEvent.compositionEnd(box())
    expect(box().value).toBe(`${original}\n\n中文`)
  })

  it.each(['send', 'attachSave'] as const)('%s failure keeps old and newly attached images and file tokens', async failure => {
    const pending = deferred()
    const attachSave = vi.fn(async (_workspace: string, _sessionId: string, files: { 名: string }[]) => {
      if (failure === 'attachSave') await pending.promise
      return { 相对路径们: files.map(file => `attachments/${file.名}`) }
    })
    const onSend = vi.fn((_text: string, _images?: readonly 图片来源[]) => failure === 'send' ? pending.promise : Promise.resolve())
    window.dawn = { pathForFile: (file: File) => `/tmp/${file.name}`, attachSave } as unknown as NonNullable<typeof window.dawn>
    render(<ConversationView session={session} items={[]} workspace="/work" onSend={onSend} />)
    fireEvent.change(box(), { target: { value: 'first' } })
    await attach('first.csv', 'text/csv'); await attach('first.png', 'image/png')
    await act(async () => { fireEvent.keyDown(box(), { key: 'Enter' }) })
    fireEvent.change(box(), { target: { value: 'new' } })
    await attach('new.csv', 'text/csv'); await attach('new.png', 'image/png')
    await act(async () => { pending.reject(new Error('late failure')) })
    expect(box().value).toBe('first @first.csv\n\nnew @new.csv ')
    expect(images()).toEqual(['不发这张：first.png', '不发这张：new.png'])
    attachSave.mockImplementation(async (_workspace, _sessionId, files) => ({ 相对路径们: files.map(file => `attachments/${file.名}`) }))
    onSend.mockResolvedValue(undefined)
    await act(async () => { fireEvent.keyDown(box(), { key: 'Enter' }) })
    expect(attachSave.mock.calls.at(-1)?.[2].map(file => file.名)).toEqual(['first.csv', 'new.csv'])
    expect(onSend.mock.calls.at(-1)?.[1]).toEqual([{ from: 'path', path: '/tmp/first.png' }, { from: 'path', path: '/tmp/new.png' }])
  })

  it.each(['conversation', 'welcome'])('失败的旧消息与新草稿有同名文件时，重试保留两份 · %s', async kind => {
    const pending = deferred()
    let index = 0
    const attachSave = vi.fn(async (_workspace: string, _sessionId: string, files: { 源路径: string }[]) => ({
      相对路径们: files.map(file => file.源路径.slice(1)),
    }))
    window.dawn = { pathForFile: () => `/dir${++index}/a.csv`, attachSave } as unknown as NonNullable<typeof window.dawn>
    const send = vi.fn().mockImplementationOnce(() => pending.promise)
    render(kind === 'welcome'
      ? <EmptyConversation agents={['ds-chat']} onStart={send} onOpenSettings={() => {}} />
      : <ConversationView session={session} items={[]} workspace="/work" onSend={send} />)
    fireEvent.change(box(), { target: { value: 'first' } })
    await attach('a.csv', 'text/csv')
    await submit(box().value)
    fireEvent.change(box(), { target: { value: 'next' } })
    await attach('a.csv', 'text/csv')
    await act(async () => { pending.reject(new Error('late failure')) })
    expect(document.querySelectorAll('.at-rail-row')).toHaveLength(2)
    await submit(box().value)
    const args = send.mock.calls.at(-1)!
    if (kind === 'welcome') {
      expect(args[4].map((f: { 源路径: string }) => f.源路径)).toEqual(['/dir1/a.csv', '/dir2/a.csv'])
      expect(args[4][0].令牌).not.toBe(args[4][1].令牌)
    } else expect(args[0]).toBe('first @dir1/a.csv\n\nnext @dir2/a.csv')
  })

  it('holds a failed submission for its original session while another composer is mounted', async () => {
    const pending = deferred()
    const attachSave = vi.fn(async (_workspace: string, _sessionId: string, files: { 名: string }[]) => ({ 相对路径们: files.map(file => `attachments/${file.名}`) }))
    window.dawn = { pathForFile: (file: File) => `/tmp/${file.name}`, attachSave } as unknown as NonNullable<typeof window.dawn>
    const onSend = vi.fn(() => pending.promise)
    const view = render(<ConversationView key="A" session={session} items={[]} workspace="/work" onSend={onSend} />)
    fireEvent.change(box(), { target: { value: 'first' } })
    await attach('first.csv', 'text/csv'); await attach('first.png', 'image/png')
    await act(async () => { fireEvent.keyDown(box(), { key: 'Enter' }) })
    const other = { ...session, sessionId: 'recovery-B' }
    view.rerender(<ConversationView key="B" session={other} items={[]} workspace="/other" onSend={() => {}} />)
    fireEvent.change(box(), { target: { value: 'B draft' } })
    await attach('B.png', 'image/png')
    act(() => { setDraft(session.sessionId, 'new A draft') })
    await act(async () => { pending.reject(new Error('late A failure')) })
    expect(box().value).toBe('B draft')
    expect(images()).toEqual(['不发这张：B.png'])
    view.rerender(<ConversationView key="A" session={session} items={[]} workspace="/work" onSend={() => {}} />)
    expect(box().value).toBe('first @first.csv\n\nnew A draft')
    expect(images()).toEqual(['不发这张：first.png'])
    // Further renders must not consume the same returned image twice.
    fireEvent.change(box(), { target: { value: `${box().value} more` } })
    expect(images()).toEqual(['不发这张：first.png'])
    view.rerender(<ConversationView key="B" session={other} items={[]} workspace="/other" onSend={() => {}} />)
    expect(box().value).toBe('B draft')
    expect(images()).toEqual(['不发这张：B.png'])
    view.rerender(<ConversationView key="A" session={session} items={[]} workspace="/work" onSend={() => {}} />)
    expect(images()).toEqual(['不发这张：first.png'])
    await act(async () => { fireEvent.keyDown(box(), { key: 'Enter' }) })
    expect(attachSave.mock.calls.at(-1)?.[2].map(file => file.名)).toEqual(['first.csv'])
  })

  it('keeps ordinary unsent attachments with their keyed owner through repeated switches',async()=>{
    const attachSave=vi.fn(async(_workspace:string,_owner:string,files:{名:string}[])=>({相对路径们:files.map(file=>`attachments/${file.名}`)}))
    window.dawn={pathForFile:(file:File)=>`/tmp/${file.name}`,attachSave} as unknown as NonNullable<typeof window.dawn>
    const onSend=vi.fn(),other={...session,sessionId:'ordinary-B'}
    const view=render(<ConversationView key="A" session={session} items={[]} workspace="/work" onSend={onSend}/>)
    fireEvent.change(box(),{target:{value:'A draft'}})
    await attach('A.csv','text/csv');await attach('A.png','image/png')
    view.rerender(<ConversationView key="B" session={other} items={[]} workspace="/work" onSend={()=>{}}/>)
    fireEvent.change(box(),{target:{value:'B draft'}})
    await attach('B.csv','text/csv');await attach('B.png','image/png')
    view.rerender(<ConversationView key="A" session={session} items={[]} workspace="/work" onSend={onSend}/>)
    expect(box().value).toBe('A draft @A.csv ');expect(images()).toEqual(['不发这张：A.png'])
    await act(async()=>{fireEvent.keyDown(box(),{key:'Enter'})})
    expect(attachSave.mock.calls.at(-1)?.[2].map(file=>file.名)).toEqual(['A.csv'])
    expect(onSend.mock.calls.at(-1)?.[1]).toEqual([{from:'path',path:'/tmp/A.png'}])
    view.rerender(<ConversationView key="B" session={other} items={[]} workspace="/work" onSend={()=>{}}/>)
    expect(box().value).toBe('B draft @B.csv ');expect(images()).toEqual(['不发这张：B.png'])
  })

  it('lets the remounted original session finish composition before claiming an older send failure', async () => {
    const pending = deferred()
    const view = render(<ConversationView key="A" session={session} items={[]} onSend={() => pending.promise} />)
    await submit('first request')
    view.rerender(<ConversationView key="B" session={{ ...session, sessionId: 'recovery-B' }} items={[]} onSend={() => {}} />)
    view.rerender(<ConversationView key="A" session={session} items={[]} onSend={() => {}} />)
    fireEvent.compositionStart(box())
    fireEvent.change(box(), { target: { value: 'zhong' } })
    await act(async () => { pending.reject(new Error('old request failed')) })
    expect(box().value).toBe('zhong')
    box().value = '中文'
    fireEvent.compositionEnd(box())
    expect(box().value).toBe('first request\n\n中文')
  })

  it('preserves newer welcome input when creating the first session fails', async () => {
    const pending = deferred()
    render(<EmptyConversation agents={['ds-chat']} onStart={() => pending.promise} onOpenSettings={() => {}} />)
    await submit('first request')
    fireEvent.change(box(), { target: { value: 'new request' } })
    await act(async () => { pending.reject(new Error('create failed')) })
    expect(box().value).toBe('first request\n\nnew request')
  })

  it('keeps newer welcome attachments alongside the failed first submission', async () => {
    const pending = deferred()
    window.dawn = { pathForFile: (file: File) => `/tmp/${file.name}` } as NonNullable<typeof window.dawn>
    const onStart = vi.fn<React.ComponentProps<typeof EmptyConversation>['onStart']>(() => pending.promise)
    render(<EmptyConversation agents={['ds-chat']} onStart={onStart} onOpenSettings={() => {}} />)
    await attach('first.csv', 'text/csv'); await attach('first.png', 'image/png')
    await act(async () => { fireEvent.keyDown(box(), { key: 'Enter' }) })
    await attach('new.csv', 'text/csv'); await attach('new.png', 'image/png')
    await act(async () => { pending.reject(new Error('create failed')) })
    expect(box().value).toBe('@first.csv\n\n@new.csv ')
    expect(images()).toEqual(['不发这张：first.png', '不发这张：new.png'])
    onStart.mockResolvedValue(undefined)
    await act(async () => { fireEvent.keyDown(box(), { key: 'Enter' }) })
    expect(onStart.mock.calls.at(-1)?.[3]).toEqual([{ from: 'path', path: '/tmp/first.png' }, { from: 'path', path: '/tmp/new.png' }])
    expect(onStart.mock.calls.at(-1)?.[4]?.map(file => file.名)).toEqual(['first.csv', 'new.csv'])
  })
})

describe("附件引用必须逐项匹配", () => {
  function prepare() {
    const attachSave = vi.fn(async (_workspace: string, _id: string, files: { 名: string }[]) =>
      ({ 相对路径们: files.map(file => `saved/${file.名}`) }))
    const onSend = vi.fn()
    window.dawn = { pathForFile: (file: File) => `/tmp/${file.name}`, attachSave } as unknown as NonNullable<typeof window.dawn>
    render(<ConversationView session={session} items={[]} workspace="/work" onSend={onSend} />)
    fireEvent.change(box(), { target: { value: '' } })
    return { attachSave, onSend }
  }

  it("移除短文件名后，同前缀的剩余文件不会让它重新落盘", async () => {
    const { attachSave, onSend } = prepare()
    await attach('a.csv', 'text/csv')
    await attach('a.csv.bak', 'text/plain')
    fireEvent.click(screen.getByRole('button', {name:'不引用 a.csv'}))
    await submit(box().value)
    expect(attachSave.mock.calls[0]?.[2].map(f => f.名)).toEqual(['a.csv.bak'])
    expect(onSend.mock.calls[0]?.[0]).toBe('@saved/a.csv.bak')
  })

  it("更长的引用排在前面时按完整文件名替换，保留句末标点和重复引用", async () => {
    const { onSend } = prepare()
    await attach('a.csv', 'text/csv')
    await attach('a.csv.bak', 'text/plain')
    await submit('比较 @a.csv.bak，@a.csv 和 @a.csv。')
    expect(onSend.mock.calls[0]?.[0]).toBe('比较 @saved/a.csv.bak，@saved/a.csv 和 @saved/a.csv。')
  })

  it("删除最后一项后，空白草稿不能被提交", async () => {
    const { onSend, attachSave } = prepare()
    await attach('a.csv', 'text/csv')
    fireEvent.click(screen.getByRole('button', {name:'不引用 a.csv'}))
    await act(async () => { fireEvent.submit(box().form!) })
    expect(onSend).not.toHaveBeenCalled()
    expect(attachSave).not.toHaveBeenCalled()
  })
})

it('开场卡只带仍在草稿中的附件，失败时引用和文件仍对应', async () => {
  const pending = deferred()
  const start = vi.fn().mockImplementationOnce(() => pending.promise)
  window.dawn = { pathForFile: (file: File) => '/tmp/' + file.name } as NonNullable<typeof window.dawn>
  render(<EmptyConversation agents={['ds-chat']} onStart={start} onOpenSettings={() => {}} />)
  await attach('a.csv', 'text/csv')
  await attach('a.csv.bak', 'text/plain')
  fireEvent.click(screen.getByRole('button', { name: '不引用 a.csv' }))
  fireEvent.click(document.querySelector('.openers button')!)
  expect(start.mock.calls[0]![1]).toMatch(/ @a\.csv\.bak$/)
  expect(start.mock.calls[0]![4].map((f: { 名: string }) => f.名)).toEqual(['a.csv.bak'])
  await act(async () => { pending.reject(new Error('failed')) })
  await submit(box().value)
  expect(start.mock.calls[1]![1]).toBe('@a.csv.bak')
  expect(start.mock.calls[1]![4]).toEqual(start.mock.calls[0]![4])
})

it('路径重复时复用引用，清洗后同名的不同路径仍能分别移除', async () => {
  const start = vi.fn()
  const paths = ['/one/a b.csv', '/two/a_b.csv', '/one/a b.csv']
  window.dawn = { pathForFile: () => paths.shift()! } as unknown as NonNullable<typeof window.dawn>
  render(<EmptyConversation agents={['ds-chat']} onStart={start} onOpenSettings={() => {}} />)
  for (const name of ['a b.csv', 'a_b.csv', 'a b.csv']) await attach(name, 'text/csv')
  expect(box().value).toBe('@a_b.csv @a_b-2.csv @a_b.csv ')
  await submit(box().value)
  expect(start.mock.calls[0]![4].map((f: { 源路径: string }) => f.源路径)).toEqual(['/one/a b.csv', '/two/a_b.csv'])
})

it.each(['welcome', 'conversation'])('外部附件不覆盖草稿中已有的项目文件引用 · %s', async kind => {
  const send = vi.fn()
  const attachSave = vi.fn(async () => ({ 相对路径们: ['uploads/a.csv'] }))
  window.dawn = { pathForFile: () => '/external/a.csv', attachSave } as unknown as NonNullable<typeof window.dawn>
  render(kind === 'welcome'
    ? <EmptyConversation agents={['ds-chat']} onStart={send} onOpenSettings={() => {}} />
    : <ConversationView session={session} items={[]} workspace="/work" onSend={send} />)
  fireEvent.change(box(), { target: { value: '比较 @a.csv 和' } })
  await attach('a.csv', 'text/csv')
  expect(box().value).toBe('比较 @a.csv 和 @a-2.csv ')
  await submit(box().value)
  if (kind === 'welcome') expect(send.mock.calls[0]![4][0].令牌).toBe('a-2.csv')
  else expect(send.mock.calls[0]![0]).toBe('比较 @a.csv 和 @uploads/a.csv')
})

it.each([true, false])('失败消息与新草稿合并时项目引用不变，外部附件独立改名 · 旧消息附文件 %s', async oldFile => {
  const pending = deferred()
  const send = vi.fn().mockImplementationOnce(() => pending.promise)
  window.dawn = { pathForFile: () => '/external/a.csv' } as unknown as NonNullable<typeof window.dawn>
  render(<EmptyConversation agents={['ds-chat']} onStart={send} onOpenSettings={() => {}} />)
  if (oldFile) await attach('a.csv', 'text/csv')
  await submit(oldFile ? box().value : '@a.csv')
  if (oldFile) fireEvent.change(box(), { target: { value: '@a.csv' } })
  else await attach('a.csv', 'text/csv')
  await act(async () => { pending.reject(new Error('failed')) })
  expect(box().value.trim()).toBe(oldFile ? '@a-2.csv\n\n@a.csv' : '@a.csv\n\n@a-2.csv')
  await submit(box().value)
  expect(send.mock.calls[1]![4][0].令牌).toBe('a-2.csv')
})

it.each(['welcome', 'conversation'])('明确移除外部附件后，再引用同名项目文件时不重新上传 · %s', async kind => {
  const send = vi.fn()
  const attachSave = vi.fn(async () => ({ 相对路径们: ['uploads/a.csv'] }))
  window.dawn = { pathForFile: () => '/external/a.csv', attachSave } as unknown as NonNullable<typeof window.dawn>
  render(kind === 'welcome'
    ? <EmptyConversation agents={['ds-chat']} onStart={send} onOpenSettings={() => {}} />
    : <ConversationView session={session} items={[]} workspace="/work" onSend={send} />)
  await attach('a.csv', 'text/csv')
  fireEvent.click(screen.getByRole('button', { name: '不引用 a.csv' }))
  expect(box().value).toBe('')
  await submit('读取项目中的 @a.csv')
  expect(attachSave).not.toHaveBeenCalled()
  expect(send).toHaveBeenCalledOnce()
  expect(send.mock.calls[0]![kind === 'welcome' ? 1 : 0]).toBe('读取项目中的 @a.csv')
  if (kind === 'welcome') expect(send.mock.calls[0]![4]).toBeUndefined()
})
