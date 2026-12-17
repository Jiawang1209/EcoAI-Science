import { mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { CodeAnalysisInput } from '../../src/protocol/code-analysis.js'
import { 只读模式该拦 } from '../../src/protocol/operations.js'
import { analyzeEditorCode } from '../../src/files/code-analysis.js'

it('bounds interpreter analysis to one editor draft and classifies its subprocess as a side effect', () => {
  const base = { sessionId: 'session', language: 'R', text: 'x <- 1', line: 1, column: 0 }
  expect(CodeAnalysisInput.safeParse(base).success).toBe(true)
  expect(CodeAnalysisInput.safeParse({ ...base, languageServer: true }).success).toBe(true)
  expect(CodeAnalysisInput.safeParse({ ...base, line: 0 }).success).toBe(false)
  expect(CodeAnalysisInput.safeParse({ ...base, text: 'x'.repeat(300_001) }).success).toBe(false)
  expect(CodeAnalysisInput.safeParse({ ...base, command: 'external' }).success).toBe(false)
  expect(只读模式该拦('analyzeCode')).toBe(true)
})

it('rejects paths outside the workspace before opening the interpreter', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ecoai-analysis-test-'))
  try {
    const root = join(dir, 'workspace')
    const outside = join(dir, 'outside.py')
    await mkdir(root)
    await writeFile(outside, 'print(42)\n')
    const input = { sessionId: 'editor', language: 'python' as const, languageServer: true, text: 'print(7)', line: 1, column: 0 }
    const missingExecutable = join(dir, 'unavailable-interpreter')
    await expect(analyzeEditorCode(root, { ...input, language: 'R' }, missingExecutable)).rejects.toMatchObject({ reason: 'missing' })
    await expect(analyzeEditorCode(root, { ...input, path: outside }, missingExecutable)).rejects.toThrow('工作区内')
    await expect(analyzeEditorCode(root, { ...input, path: '../outside.py' }, missingExecutable)).rejects.toThrow('工作区内')
    if (process.platform !== 'win32') {
      await symlink(outside, join(root, 'outside.py'))
      await expect(analyzeEditorCode(root, { ...input, path: 'outside.py' }, missingExecutable)).rejects.toThrow('工作区内')
    }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
