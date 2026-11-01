const text = value => typeof value === 'string' ? value : (value ?? []).filter(block => block.type === 'text').map(block => block.text ?? '').join('\n')
/** Shared by dev:mock and Electron acceptance; use only this turn's real search result. */
export function skillRetrievalMockTool(body) {
  const messages = body.messages ?? []
  const index = messages.findLastIndex(message => message.role === 'user')
  if (!text(messages[index]?.content).includes('技能检索验收')) return undefined
  const available = name => (body.tools ?? []).some(tool => tool.function?.name === name)
  const current = messages.slice(index + 1)
  const calls = current.flatMap(message => message.tool_calls ?? [])
  const results = current.filter(message => message.role === 'tool').map(message => ({
    name: message.name ?? calls.find(call => call.id === message.tool_call_id)?.function?.name,
    content: text(message.content),
  }))
  if (!results.length) return available('search_skills') ? { toolName: 'search_skills', args: { query: 'EDA', limit: 3 } } : undefined
  if (results.length !== 1 || results[0].name !== 'search_skills' || !available('use_skill')) return undefined
  try {
    const name = JSON.parse(results[0].content).items?.[0]?.name
    if (typeof name === 'string' && name) return { toolName: 'use_skill', args: { name, limit: 4000 } }
  } catch { /* A denied or failed search cannot authorize a fabricated package name. */ }
  return undefined
}
