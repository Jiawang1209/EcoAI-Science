import { FRESH_KERNEL_CODE } from './rehearsal-fresh-proof.mjs'

/** Model decision only; the actual application kernel must produce the evidence. */
export function freshInstallTool(body) {
  const messages = body.messages ?? [], index = messages.findLastIndex(message => message.role === 'user')
  const content = messages[index]?.content
  const text = typeof content === 'string' ? content : (content ?? []).filter(block => block.type === 'text').map(block => block.text ?? '').join('\n')
  if (!text.includes('Owned fresh kernel') || !body.tools?.some(tool => tool.function?.name === 'run_code')) return undefined
  if (messages.slice(index + 1).some(message => message.tool_calls?.some(call => call.function?.name === 'run_code'))) return undefined
  return { toolName: 'run_code', args: { language: 'python', code: FRESH_KERNEL_CODE } }
}
