import { expect, it } from 'vitest'
import { 剥掉粘贴标记, 扫引用, 请求内核语言 } from '../../src/files/mentions.js'
import type { Cell } from '../../src/protocol/notebook-cells.js'
import { researchExecutionHints, researchNoteDraft, researchNoteKey, researchNoteLimit, researchWorkspace, sessionResearchNoteKey } from '../../src/ui/project-research.js'

const cell = (id: string, changes: Partial<Cell> = {}): Cell => ({
  id, n: 8, language: 'R', languageKnown: true, who: 'you', status: 'ok', outputs: [],
  code: 'points <- sf::st_read("/private-folder/observations.gpkg"); plot(points)',
  ...changes,
})

it('keys the same project workspace consistently and distinguishes machines with matching paths', () => {
  const local = researchWorkspace('/workspace/project')!
  const remote = researchWorkspace('/irrelevant', { connectionId: 'remote-a', cwd: '/workspace/project' })!
  expect(researchNoteKey(researchWorkspace('/workspace/project')!)).toBe(researchNoteKey(local))
  expect(researchNoteKey(remote)).not.toBe(researchNoteKey(local))
  expect(researchWorkspace('/irrelevant', { connectionId: 'remote-a' })).toBeUndefined()
  expect(researchNoteKey(researchWorkspace(undefined, { connectionId: 'remote-b', cwd: remote.path })!)).not.toBe(researchNoteKey(remote))
})

it('extracts bounded hints from executed cells without lifting file paths or arbitrary code text', () => {
  const source = [
    cell('valid', { code: cell('base').code + '; print("raw-output-marker")' }),
    cell('unrecorded', { languageKnown: false, code: 'read_csv("missing.csv")' }),
    cell('pending', { status: 'running', code: 'read_csv("pending.csv")' }),
  ]
  const hints = researchExecutionHints(source, new Map([['valid', '/home/user/estimates.R']]))
  expect(JSON.parse(hints)).toMatchObject({
    n: 8, language: 'R', script: 'estimates.R', fileHints: ['observations.gpkg'],
    callHints: ['st_read', 'plot', 'print'],
  })
  expect(hints).not.toMatch(/private-folder|raw-output-marker|pending|missing/)
  const many = researchExecutionHints(Array.from({ length: 30 }, (_, index) => cell(String(index))), new Map())
  expect(many.split('\n')).toHaveLength(12)
  expect(many.length).toBeLessThanOrEqual(researchNoteLimit)
  expect(researchNoteDraft('line one\nline two')).toContain('> line one\n> line two')
})

it('keeps at-signs in inserted notes as quoted text', () => {
  const draft = researchNoteDraft('旧记录使用 @R 分析 @forest.csv。')
  expect(剥掉粘贴标记(draft)).toContain('> 旧记录使用 @R 分析 @forest.csv。')
  expect(扫引用(draft)).toEqual([])
  expect(请求内核语言(draft)).toEqual([])
})

it('uses independent keys and quotes attached notes for the current conversation', () => {
  const workspace = researchWorkspace('/workspace/forest')!
  expect(sessionResearchNoteKey('chat-a')).not.toBe(sessionResearchNoteKey('chat-b'))
  expect(sessionResearchNoteKey(workspace.key)).not.toBe(researchNoteKey(workspace))
  const attached = researchNoteDraft('先核对 @forest.csv 的样点。', 'session')
  expect(attached).toContain('供当前会话核对')
  expect(剥掉粘贴标记(attached)).toContain('> 先核对 @forest.csv 的样点。')
  expect(扫引用(attached)).toEqual([])
})
