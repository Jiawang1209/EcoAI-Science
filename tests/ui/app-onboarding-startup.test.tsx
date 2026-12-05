import { beforeEach, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { App } from '../../src/ui/App.js'
import { createClient } from '../../src/ui/client.js'
import { OPERATIONS, WORKBENCH_PROTOCOL_VERSION, type SessionSummary } from '../../src/protocol/index.js'
import { $credentialsLoaded, $providersLoaded, $activeSessionId, $dockOpen, $tempSessions, setActiveSessionId, setDockOpen, setCredentials } from '../../src/ui/state/index.js'
import { 读引导完成, 读跳过, 记引导完成, 记跳过 } from '../../src/ui/setup-wizard.js'

vi.mock('../../src/ui/terminal.js', () => ({ TerminalPane: () => <div /> }))
beforeEach(() => { localStorage.clear(); 记跳过(false) })

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(done => { resolve = done })
  return { promise, resolve }
}
function harness() {
  const providers = deferred<unknown>(), credentials = deferred<unknown>()
  const calls: string[] = [], sessions: SessionSummary[] = []
  const client = createClient(async op => {
    calls.push(op)
    const data = op === 'getProviders' ? await providers.promise
      : op === 'listCredentials' ? await credentials.promise
      : op === 'getCapabilities' ? { workbenchProtocolVersion: WORKBENCH_PROTOCOL_VERSION, operations: Object.keys(OPERATIONS), entityTypes: [], maxPageSize: 200, readOnly: false }
      : op === 'getUpdateState' || op === 'checkUpdate' ? { 自动检查: false, 状态: { 阶段: 'idle', 当前: '0.0.5' } }
      : op === 'listKnownProviders' ? { providers: ['deepseek'], models: { deepseek: ['deepseek-flash'] } }
      : op === 'listBots' ? { bots: [] }
      : op === 'listMcpServers' ? { servers: [], problems: [] }
      : op === 'listPlugins' ? { plugins: [] }
      : op === 'listArchivedSessions' ? { sessions: [] }
      : op === 'subscribeSession' ? { sessionId: 'existing', kind: 'native', revision: 0, items: [], terminal: '', terminalTrimmed: false, state: 'alive' }
      : op === 'listTemporarySessions' || op === 'listSessions' ? sessions
      : op === 'getInterpreters' ? {}
      : []
    return { ok: true, workbenchProtocolVersion: WORKBENCH_PROTOCOL_VERSION, data, warnings: [] }
  }, () => () => {}, async () => null)
  return { client, calls, providers, credentials, sessions }
}
const empty = { agents: [], providers: [] }
const oldEmptyCopy = /还没有可用的 agent|配置里还没有可用的 agent|配置文件里没有 agent/

it('启动凭证未返回时等待，不闪引导和旧 agent 空态', async () => {
  const h = harness()
  const { container } = render(<App client={h.client} />)
  await waitFor(() => expect(h.calls).toContain('getProviders'))
  expect(container.textContent).not.toMatch(oldEmptyCopy)
  expect(screen.queryByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeNull()
})

it.each(['providers', 'credentials'] as const)('凭证返回后首次无配置才显示引导，%s 先返回不闪旧空态', async first => {
  const h = harness()
  const { container } = render(<App client={h.client} />)
  await waitFor(() => expect(h.calls).toContain('getProviders'))
  await act(async () => {
    if (first === 'providers') h.providers.resolve(empty)
    else h.credentials.resolve({ configured: [], encrypted: true })
  })
  expect(container.textContent).not.toMatch(oldEmptyCopy)
  expect(Boolean(screen.queryByRole('heading', { name: '欢迎使用 EcoAI-Science' }))).toBe(first === 'credentials')
  await act(async () => {
    if (first === 'providers') h.credentials.resolve({ configured: [], encrypted: true })
    else h.providers.resolve(empty)
  })
  await waitFor(() => expect($providersLoaded.get() && $credentialsLoaded.get()).toBe(true))
  expect(screen.getByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeTruthy()
  expect(screen.getByRole('list', { name: '设置进度' }).children).toHaveLength(4)
  expect(container.textContent).not.toMatch(oldEmptyCopy)
  fireEvent.click(screen.getByRole('button', { name: '先跳过' }))
  expect(screen.queryByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeNull()
  expect(container.textContent).not.toMatch(oldEmptyCopy)
  fireEvent.click(screen.getByRole('button', { name: '打开配置向导' }))
  expect(screen.getByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeTruthy()
})

it.each(['configured', 'broken'] as const)('首次读取已有 %s 凭证元数据不强迫重走介绍，也不保存密钥到UI', async kind => {
  const h = harness()
  render(<App client={h.client} />)
  await act(async () => {
    h.credentials.resolve(kind === 'configured' ? { configured: ['deepseek'], encrypted: true, verified: false } : { configured: [], broken: ['deepseek'], verified: true, encrypted: true })
    h.providers.resolve(empty)
  })
  expect(screen.queryByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeNull()
  expect(读引导完成()).toBe(true)
  expect(JSON.stringify(localStorage)).not.toContain('deepseek')
})

it('未配置用户已进入引导后，后台发现凭证不能自动关闭或重置步骤', async () => {
  const h = harness()
  render(<App client={h.client} />)
  await act(async () => { h.credentials.resolve({ configured: [], verified: true }); h.providers.resolve(empty) })
  fireEvent.click(screen.getByRole('button', { name: '下一页' }))
  await act(async () => setCredentials({ configured: ['deepseek'], encrypted: true, verified: true }))
  expect(screen.getByRole('heading', { name: '让研究工作在这里衔接' })).toBeTruthy()
})

it('从已有会话及终端面板重新打开向导，不被当前视图挡住，也不删除会话', async () => {
  记跳过(true)
  const h = harness()
  render(<App client={h.client} />)
  await act(async () => {
    h.providers.resolve({ agents: [{ agentId: 'chat', kind: 'native', provider: 'deepseek', model: 'deepseek-flash' }], providers: [{ providerId: 'deepseek', models: ['deepseek-flash'] }] })
    h.credentials.resolve({ configured: [], encrypted: true })
  })
  await waitFor(() => expect($providersLoaded.get() && $credentialsLoaded.get()).toBe(true))
  await act(async () => {
    h.sessions.push({ sessionId: 'existing', projectId: 'p1', agentId: 'chat', kind: 'native', state: 'alive', title: '已有会话', pinned: false, sortOrder: 0, createdAt: '2026-10-31T00:00:00Z' })
    $tempSessions.set([...h.sessions])
    setActiveSessionId('existing'); setDockOpen(true)
  })
  fireEvent.click(screen.getByRole('button', { name: /还没有填任何 API key/ }))
  expect($activeSessionId.get()).toBe("existing")
  expect($dockOpen.get()).toBe(true)
  expect($tempSessions.get().some(s => s.sessionId === 'existing')).toBe(true)
  expect(screen.getByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeTruthy()
})


it.each(['unlocked', 'unreadable'] as const)('曾完成引导者凭证核验为 %s 均不重走介绍；手动重开保持长期记录', async result => {
  记引导完成(); 记跳过(true)
  const h = harness()
  render(<App client={h.client} />)
  await act(async () => {
    h.providers.resolve(empty)
    h.credentials.resolve({ configured: ['deepseek'], encrypted: true, verified: false })
  })
  expect(screen.queryByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeNull()
  await act(async () => setCredentials(result === 'unlocked'
    ? { configured: ['deepseek'], encrypted: true, verified: true }
    : { configured: [], encrypted: false, verified: true, broken: ['deepseek'] }))
  expect(screen.queryByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: '导航栏' }))
  expect(screen.getByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeTruthy()
  expect(读引导完成()).toBe(true); expect(读跳过()).toBe(true)
  if (result === 'unreadable') {
    fireEvent.click(screen.getByRole('button', { name: '下一页' }))
    fireEvent.click(screen.getByRole('button', { name: '下一页' }))
    expect(screen.getByText(/上一版保存的 key 解不开了/)).toBeTruthy()
  }
})

it('曾完成引导但缺少凭证不自动显示，用户可主动从欢迎页重新打开', async () => {
  记引导完成()
  const h = harness()
  render(<App client={h.client} />)
  await act(async () => { h.providers.resolve(empty); h.credentials.resolve({ configured: [], encrypted: true, verified: true }) })
  expect(screen.queryByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: '打开配置向导' }))
  expect(screen.getByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: '下一页' }))
  expect(screen.getByRole('heading', { name: '让研究工作在这里衔接' })).toBeTruthy()
  expect(screen.queryByLabelText('API key')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: '下一页' }))
  expect(screen.getByLabelText('API key')).toBeTruthy()
})


it.each(['completed', 'skipped'] as const)('已有凭据且 %s 的用户手动打开及重开向导时重新加载服务商和模型目录', async marker => {
  if (marker === 'completed') 记引导完成()
  else 记跳过(true)
  const h = harness()
  const { container } = render(<App client={h.client} />)
  await act(async () => {
    h.providers.resolve(empty)
    h.credentials.resolve({ configured: ['deepseek'], encrypted: true, verified: true })
  })
  expect(screen.queryByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeNull()
  expect(h.calls.filter(op => op === 'listKnownProviders')).toHaveLength(0)
  for (let opening = 1; opening <= 2; opening++) {
    fireEvent.click(screen.getByRole('button', { name: '导航栏' }))
    fireEvent.click(screen.getByRole('button', { name: '下一页' }))
    fireEvent.click(screen.getByRole('button', { name: '下一页' }))
    await waitFor(() => expect(h.calls.filter(op => op === 'listKnownProviders')).toHaveLength(opening))
    await waitFor(() => expect(Array.from((screen.getByLabelText('服务商') as HTMLSelectElement).options, o => o.value)).toEqual(['deepseek']))
    await waitFor(() => expect(Array.from(container.querySelectorAll('#setup-models option'), o => (o as HTMLOptionElement).value)).toEqual(['deepseek-flash']))
    expect((screen.getByLabelText('API key') as HTMLInputElement).value).toBe('')
    fireEvent.click(screen.getByRole('button', { name: '先跳过' }))
    expect(读引导完成()).toBe(true)
    expect(读跳过()).toBe(true)
  }
  expect(h.calls).not.toContain('setCredential')
})
