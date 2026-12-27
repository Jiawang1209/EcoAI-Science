import { routeActionMessage } from '../../src/protocol/analysis-route.js'
import { route } from './analysis-route-fixture.js'
import { afterEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { autoArrangementPrompt } from '../../src/protocol/task-arrangement.js'
import { attachProjectResearchRules } from '../../src/protocol/project-research-context.js'
import { TranscriptRow } from '../../src/ui/views.js'

afterEach(() => vi.unstubAllGlobals())

const goal = '核对 input.csv，保留每个样地'
const adjustment = '分组报告\n不要插补'
const visible = goal + '\n\n调整要求：\n' + adjustment
const fourRole = autoArrangementPrompt(goal, adjustment, 'four-role')
const withRules = (text: string) => attachProjectResearchRules(text, [{ text: '项目内部规则', source: '试验' }])
const edited = fourRole + ' 用户补充'

it.each([
  ['ordinary plan', autoArrangementPrompt(goal), goal],
  ['four roles and adjustments', fourRole, visible],
  ['project context on a plan', withRules(fourRole), visible],
  ['project context on a question', withRules(goal), goal],
  ['edited envelope stays literal', edited, edited],
])('shows, copies and edits the user text for %s', async (_, text, expected) => {
  const writeText = vi.fn(async (_value: string) => {})
  vi.stubGlobal('navigator', Object.create(navigator, { clipboard: { value: { writeText } } }))
  const onResend = vi.fn()
  const item = { type: 'turn', id: 'user-1', who: 'user', text, final: true } as const
  const { container } = render(<TranscriptRow item={item} agentId="model" nameOf={id => id} onResend={onResend} />)
  expect(container.textContent).not.toContain('项目内部规则')
  if (text !== edited) expect(container.textContent).not.toContain('propose_plan')
  fireEvent.click(screen.getByRole('button', { name: '复制我说的这段' }))
  await waitFor(() => expect(writeText).toHaveBeenCalled())
  expect(writeText.mock.calls[0]?.[0]).toBe(expected)
  fireEvent.click(screen.getByRole('button', { name: '修改' }))
  const input = screen.getByRole('textbox', { name: '修改这段话' }) as HTMLTextAreaElement
  expect(input.value).toBe(expected)
  fireEvent.keyDown(input, {key: 'Enter'})
  expect(onResend).toHaveBeenCalledWith(expected, text)
  expect(item.text).toBe(text)
})

it('formats a route action without disclosing the host marker or project context', () => {
  const text = withRules(routeActionMessage(route(), 'S1', 'view'))
  const item = { type: 'turn', id: 'route', who: 'user', text, final: true } as const
  const { container } = render(<TranscriptRow item={item} agentId="model" nameOf={id => id} />)
  expect(container.textContent).toContain('查看步骤 S1')
  expect(container.textContent).toContain('请解释')
  expect(container.textContent).not.toMatch(/analysis_route_action|ecoai-project-research-rules|项目内部规则/)
})
