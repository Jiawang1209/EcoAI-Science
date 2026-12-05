/** Shared dev:mock / Electron demo. Source references never grant extra permissions. */
export function evidenceHandoffTool(body) {
  const text = value => typeof value === 'string' ? value : Array.isArray(value)
    ? value.filter(block => block?.type === 'text').map(block => block.text ?? '').join('') : ''
  const messages = body.messages ?? []
  const index = messages.findLastIndex(message => message.role === 'user')
  if (index < 0 || !text(messages[index].content).includes('演示证据交接')) return
  const names = new Set((body.tools ?? []).map(tool => tool.function?.name ?? tool.name))
  if (!names.has('subagent_context_sources') || !names.has('subagent')) return

  const turn = messages.slice(index + 1)
  const calls = turn.flatMap(message => message.role === 'assistant' ? message.tool_calls ?? [] : [])
  if (calls.some(call => call.function?.name === 'subagent')) return
  const source = calls.findLast(call => call.function?.name === 'subagent_context_sources')
  if (!source) return {toolName: 'subagent_context_sources', args: {}}
  if (typeof source.id !== 'string' || !source.id.trim()) return
  const response = turn.findLast(message => message.role === 'tool' && message.tool_call_id === source.id)
  let catalog
  try { catalog = JSON.parse(text(response?.content)) } catch { return }
  if (!catalog || catalog.error !== undefined || !Array.isArray(catalog.messages)) return
  const valid = catalog.messages.filter(message => typeof message?.id === 'string' && message.id.trim()
    && typeof message.preview === 'string')
  const early = valid.find(message => message.preview.includes('早期约束')) ?? valid[0]
  if (!early) return
  const step = catalog.route?.steps?.[0]?.id
  return {toolName: 'subagent', args: {
    agent: 'data-auditor',
    task: '只读报告收到的早期方法和单位要求。不要读取或执行无关文件。',
    handoff: {recentMessages: 1, messageIds: [early.id],
      ...(typeof step === 'string' && step.trim() ? {routeStepId: step} : {})},
  }}
}
