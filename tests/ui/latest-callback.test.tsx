import { fireEvent, render, renderHook, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ComposerInputSurface } from '../../src/ui/composer-input-surface.js'
import { useLatestCallback } from '../../src/ui/latest-callback.js'
import { ConversationView } from '../../src/ui/views.js'
import type { SessionSummary } from '../../src/protocol/index.js'

it('memo skips parent callback churn while real events call the latest committed closure', () => {
  let renders = 0, result = ''
  function Button({ action }: { action: (value: string) => string }) { renders++; return <button onClick={() => { result = action('value') }}>run</button> }
  function View({ action, session }: { action: (value: string) => string; session: string }) {
    const callback = useLatestCallback(action)
    return <ComposerInputSurface language="zh" fingerprint={[session, callback]}><Button action={callback} /></ComposerInputSurface>
  }
  const old = vi.fn(value => `A:${value}`), next = vi.fn(value => `B:${value}`)
  const { rerender } = render(<View action={old} session="A" />)
  rerender(<View action={next} session="A" />)
  expect(renders).toBe(1)
  fireEvent.click(screen.getByRole('button', { name: 'run' }))
  expect(old).not.toHaveBeenCalled(); expect(result).toBe('B:value')
  rerender(<View action={old} session="B" />)
  expect(renders).toBe(2)
  fireEvent.click(screen.getByRole('button', { name: 'run' })); expect(result).toBe('A:value')
})

it('preserves optional capability presence and exact return, rejection and synchronous errors', async () => {
  const original = () => Promise.resolve('first')
  const { result, rerender } = renderHook(({ callback }: { callback: (() => Promise<string>) | undefined }) => useLatestCallback(callback), { initialProps: { callback: original as (() => Promise<string>) | undefined } })
  const stable = result.current
  rerender({ callback: undefined }); expect(result.current).toBeUndefined()
  const rejection = Promise.reject(new Error('rejected')); void rejection.catch(() => {})
  rerender({ callback: () => rejection }); expect(result.current).toBe(stable)
  expect(result.current!()).toBe(rejection); await expect(result.current!()).rejects.toThrow('rejected')
  rerender({ callback: () => { throw new Error('sync') } }); expect(() => result.current!()).toThrow('sync')
})

it('Escape uses the latest abort closure and readonly placeholder updates with stable callbacks', () => {
  const session: SessionSummary = { sessionId: 'latest-abort', projectId: 'p', agentId: 'a', kind: 'native', pinned: false, sortOrder: 0, state: 'alive', createdAt: '2026-11-01' }
  const send = vi.fn(), first = vi.fn(), next = vi.fn()
  const items = [{ type: 'turn' as const, id: 'running', who: 'agent' as const, text: 'running', final: false }]
  const { rerender } = render(<ConversationView session={session} items={items} onSend={send} onAbort={first} />)
  rerender(<ConversationView session={session} items={items} onSend={send} onAbort={next} />)
  fireEvent.keyDown(screen.getByPlaceholderText(/输入问题/), { key: 'Escape' })
  expect(first).not.toHaveBeenCalled(); expect(next).toHaveBeenCalledTimes(1)
  rerender(<ConversationView session={session} items={[]} onSend={send} disabled readOnlyReason="reason A" />)
  rerender(<ConversationView session={session} items={[]} onSend={send} disabled readOnlyReason="reason B" />)
  expect(screen.getByPlaceholderText('reason B')).toBeTruthy()
})
