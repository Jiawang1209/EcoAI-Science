import { afterAll, beforeAll, expect, it } from 'vitest'
// @ts-expect-error development and Electron share this JavaScript inference server
import { startMockInferenceServer } from '../../scripts/mock-inference-server.mjs'
let server: Awaited<ReturnType<typeof startMockInferenceServer>>
beforeAll(async () => { server = await startMockInferenceServer() })
afterAll(async () => { await server.close() })
const tools = ['search_skills', 'use_skill'].map(name => ({ type: 'function', function: { name, parameters: { type: 'object' } } }))
async function ask(messages: object[]) {
  const response = await fetch(server.url + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'deepseek-flash', messages, tools, stream: false }) })
  return (await response.json()).choices[0].message
}
it('shared mock reads only a name actually returned by this turn and stops after reading', async () => {
  const messages: object[] = [{ role: 'user', content: '技能检索验收：先找 EDA 方法，再读说明' }]
  const search = await ask(messages)
  expect(search.tool_calls?.[0]?.function.name).toBe('search_skills')
  expect(JSON.parse(search.tool_calls[0].function.arguments).query).toBe('EDA')
  messages.push(search, { role: 'tool', tool_call_id: search.tool_calls[0].id, content: JSON.stringify({ items: [{ name: 'actual-result' }] }) })
  const read = await ask(messages)
  expect(read.tool_calls?.[0]?.function.name).toBe('use_skill')
  expect(JSON.parse(read.tool_calls[0].function.arguments).name).toBe('actual-result')
  messages.push(read, { role: 'tool', tool_call_id: read.tool_calls[0].id, content: JSON.stringify({ content: 'Instructions only' }) })
  expect((await ask(messages)).tool_calls).toBeUndefined()
  messages.push({ role: 'user', content: '技能检索验收：新一轮' })
  expect((await ask(messages)).tool_calls?.[0]?.function.name).toBe('search_skills')
})
it.each([{ items: [] }, { error: 'search denied' }])('does not invent a package name after an empty or failed search: %o', async result => {
  const messages: object[] = [{ role: 'user', content: '技能检索验收' }, { role: 'assistant', tool_calls: [{ id: 'search', type: 'function', function: { name: 'search_skills', arguments: '{}' } }] }, { role: 'tool', tool_call_id: 'search', content: JSON.stringify(result) }]
  expect((await ask(messages)).tool_calls).toBeUndefined()
})
