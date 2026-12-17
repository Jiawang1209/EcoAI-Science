import { expect, it } from 'vitest'
import { OPERATIONS } from '../../src/protocol/operations.js'
import {
  attachProjectResearchRules, isOrdinaryResearchMessage, ProjectResearchRulesSchema, stripHistoricalProjectResearchRules,
  stripProjectResearchRules, withoutProjectResearchRules,
} from '../../src/protocol/project-research-context.js'
import { 指令文本 } from '../../src/policy/execution-boundary.js'

const rules = [{ text: '保留所有样点 <source> @forest.csv', source: '取样方案' }]

it('accepts bounded optional rules without changing existing writes', () => {
  const request = { sessionId: 'session', data: '整理样点', as: 'user' }
  expect(OPERATIONS.writeToSession.request.parse(request)).toEqual(request)
  expect(OPERATIONS.writeToSession.request.parse({ ...request, projectResearchRules: rules })).toMatchObject({ projectResearchRules: rules })
  expect(ProjectResearchRulesSchema.safeParse(Array.from({ length: 7 }, () => rules[0])).success).toBe(false)
  expect(ProjectResearchRulesSchema.safeParse([{ text: ' ', source: '' }]).success).toBe(false)
  expect(ProjectResearchRulesSchema.safeParse([{ text: '字'.repeat(301), source: '' }]).success).toBe(false)
})

it('keeps scope and file tokens out of instructions and sanitizes stored user history', () => {
  const original = '先不要执行'
  const live = attachProjectResearchRules(original, rules)
  expect(live).toContain('保留所有样点')
  expect(live).not.toContain('@forest.csv')
  expect(live).not.toContain('<source>')
  expect(stripProjectResearchRules(live)).toBe(original)
  expect(指令文本(live)).toBe(original)
  expect(stripProjectResearchRules(live + '追加文字')).toBe(live + '追加文字')
  const previous = { role: 'user', content: [{ type: 'text', text: live }, { type: 'image', id: 'test' }] }
  const reply = { role: 'assistant', content: live }
  const current = { role: 'user', content: attachProjectResearchRules('核对结果', rules) }
  const stored = withoutProjectResearchRules(previous)
  expect(stored.content).toEqual([{ type: 'text', text: original }, previous.content[1]])
  expect(stripHistoricalProjectResearchRules([previous, reply, current])).toEqual([stored, reply, current])
  expect(previous.content[0]?.text).toBe(live)
  expect(withoutProjectResearchRules(reply)).toBe(reply)
})

it('recognizes commands and generated workbench prompts', () => {
  expect(isOrdinaryResearchMessage('整理分组。')).toBe(true)
  for (const text of [' /plan 核对结果', '/bot:lab 检查', '<!-- dawn-script-edit:abc -->',
    '[analysis_route_action] {"routeId":"r","revision":1,"stepId":"s","action":"view"}\n检查步骤',
    '<run-code-request languages="R">执行</run-code-request>']) {
    expect(isOrdinaryResearchMessage(text)).toBe(false)
  }
})
