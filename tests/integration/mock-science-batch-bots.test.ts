import { expect, it } from 'vitest'
// @ts-expect-error shared deterministic JavaScript fixture
import { scienceBatchScenario } from '../../scripts/mock-science-batch.mjs'

type Message = { role: string; content?: string; tool_call_id?: string; tool_calls?: { id: string; function: { name: string; arguments: string } }[] }
const user = (content = '科研批量验收：合成数据测试'): Message => ({ role: 'user', content })
const call = (id: string, name: string): Message => ({ role: 'assistant', tool_calls: [{ id, function: { name, arguments: '{}' } }] })
const result = (id: string, value: unknown): Message => ({ role: 'tool', tool_call_id: id, content: JSON.stringify(value) })
const bots = [
  { id: 'real-review', name: 'review', role: '科研独立审阅' },
  { id: 'real-check', name: 'check', role: '科研数据核查' },
  { id: 'real-analyze', name: 'analyze', role: '科研分析执行' },
]
const executors = { check: { botId: 'real-check' }, analyze: { botId: 'real-analyze' }, review: { botId: 'real-review' } }
const route = { routeId: 'actual-route', revision: 4 }

it.each(['pass', 'basic-error', 'numeric-error', 'incremental', 'parallel'])('retains the default agent path and rule boundaries for %s', mode => {
  const scenario = scienceBatchScenario(mode)
  expect(scenario.toolCall({ messages: [user()] }).toolName).toBe('update_analysis_route')
  const started = scenario.toolCall({ messages: [user(), call('route', 'update_analysis_route'), result('route', route)] })
  expect(started.toolName).toBe('start_science_batch')
  expect(started.args.executors).toEqual({ check: { agent: 'pipeline-check' }, analyze: { agent: 'pipeline-analyze' }, review: { agent: 'pipeline-review' } })
  expect(Boolean(started.args.template.validation)).toBe(['numeric-error', 'incremental', 'parallel'].includes(mode))
  expect(started.args.concurrency).toBe(mode === 'parallel' ? 2 : undefined)
})

it('selects explicit Bot roles from this turn and correlates roster and route results by call ID', () => {
  const scenario = scienceBatchScenario('pass', { botExecutors: true })
  const current = [user()]
  expect(scenario.toolCall({ messages: current })).toEqual({ toolName: 'bot_list', args: {} })
  current.push(call('roster', 'bot_list'), result('roster', bots))
  expect(scenario.toolCall({ messages: current }).toolName).toBe('update_analysis_route')
  current.push(call('unrelated', 'read'), call('route', 'update_analysis_route'), result('route', route), result('unrelated', bots.map(b => ({ ...b, id: 'wrong-' + b.id }))))
  const started = scenario.toolCall({ messages: current })
  expect(started.toolName).toBe('start_science_batch')
  expect(started.args).toMatchObject({ routeId: 'actual-route', revision: 4, executors })
  expect(started.args.template.validation).toBeUndefined() // pass must not silently become numeric verification.
})

it.each([
  ['missing role', bots.filter(b => b.role !== '科研数据核查')],
  ['ambiguous role', [...bots, { ...bots[1]!, id: 'another-check' }]],
  ['duplicate ID', bots.map(b => ({ ...b, id: 'same-id' }))],
  ['empty ID', bots.map((b, i) => i ? b : { ...b, id: '' })],
] as const)('rejects %s instead of guessing a Bot or falling back to agents', (_label, roster) => {
  const scenario = scienceBatchScenario('pass', { botExecutors: true })
  expect(() => scenario.toolCall({ messages: [user(), call('roster', 'bot_list'), result('roster', roster)] })).toThrow(/Bot|bot|名册|角色|ID/)
})

it('refreshes the roster for incremental replay and preserves the real source identity', () => {
  const scenario = scienceBatchScenario('incremental', { botExecutors: true })
  const messages = [user(), call('old-roster', 'bot_list'), result('old-roster', bots.map(b => ({ ...b, id: 'old-' + b.id }))), user('局部重跑：复用 A，仅重跑 B')]
  expect(scenario.toolCall({ messages })).toEqual({ toolName: 'bot_list', args: {} })
  messages.push(call('fresh-roster', 'bot_list'), result('fresh-roster', bots))
  expect(scenario.toolCall({ messages })).toEqual({ toolName: 'science_batch_status', args: {} })
  const source = { route, teamId: 'pipeline-' + 'a'.repeat(24), batch: { stateRevision: 7 } }
  messages.push(call('source', 'science_batch_status'), result('source', source))
  const started = scenario.toolCall({ messages })
  expect(started.toolName).toBe('start_science_batch')
  expect(started.args).toMatchObject({ routeId: route.routeId, revision: route.revision, executors, reuseFrom: { teamId: source.teamId, stateRevision: 7 } })
  expect(started.args.template.validation).toMatchObject({ column: 'x', metric: 'mean', unit: 'm' })
})
