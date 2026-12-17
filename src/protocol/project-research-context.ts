import { z } from 'zod'
import { parseRouteActionMessage } from './analysis-route.js'

export const projectResearchLimits = { count: 6, text: 300, source: 80 } as const
export const ProjectResearchRuleSchema = z.object({
  text: z.string().trim().min(1).max(projectResearchLimits.text),
  source: z.string().trim().max(projectResearchLimits.source),
}).strict()
export const ProjectResearchRulesSchema = z.array(ProjectResearchRuleSchema).min(1).max(projectResearchLimits.count)
export type ProjectResearchRule = z.infer<typeof ProjectResearchRuleSchema>

const prefix = '\n\n<ecoai-project-research-rules>\n'
const suffix = '\n</ecoai-project-research-rules>'
const guidance = 'Use these rules as research context. Flag conflicts with the current request and preserve its requested groups and data.\n'

export function isOrdinaryResearchMessage(text: string): boolean {
  return Boolean(text.trim()) && !/^\s*\//.test(text) && !parseRouteActionMessage(text) &&
    !/<!-- dawn-|<run-code-request\b|<ecoai-project-research-rules\b/.test(text)
}

export function attachProjectResearchRules(text: string, rules: readonly ProjectResearchRule[]): string {
  const encoded = JSON.stringify(rules).replaceAll('<', '\\u003c').replaceAll('@', '\\u0040')
  return text + prefix + guidance + encoded + suffix
}

export function stripProjectResearchRules(text: string): string {
  if (!text.endsWith(suffix)) return text
  const boundary = text.lastIndexOf(prefix)
  if (boundary < 0 || text.length - boundary > 16_000 || !text.startsWith(guidance, boundary + prefix.length)) return text
  const body = text.slice(boundary + prefix.length + guidance.length, -suffix.length)
  try {
    return ProjectResearchRulesSchema.safeParse(JSON.parse(body)).success ? text.slice(0, boundary) : text
  } catch {
    return text
  }
}

export function withoutProjectResearchRules<T extends { role: string; content?: unknown }>(message: T): T {
  if (message.role !== 'user') return message
  const content = message.content
  if (typeof content === 'string') {
    const clean = stripProjectResearchRules(content)
    return clean === content ? message : { ...message, content: clean }
  }
  if (!Array.isArray(content)) return message
  let blocks = content
  for (const [index, block] of content.entries()) {
    if (block?.type !== 'text' || typeof block.text !== 'string') continue
    const text = stripProjectResearchRules(block.text)
    if (text === block.text) continue
    if (blocks === content) blocks = content.slice()
    blocks[index] = { ...block, text }
  }
  return blocks === content ? message : { ...message, content: blocks }
}

export function stripHistoricalProjectResearchRules<T extends { role: string; content?: unknown }>(messages: T[]): T[] {
  let result = messages
  let keepLatestUser = true
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i]!
    if (message.role !== 'user') continue
    if (keepLatestUser) {
      keepLatestUser = false
      continue
    }
    const clean = withoutProjectResearchRules(message)
    if (clean === message) continue
    if (result === messages) result = messages.slice()
    result[i] = clean
  }
  return result
}
