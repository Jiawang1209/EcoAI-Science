import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { previewPythonRename } from '../../src/files/code-rename.js'
import { CodeRenameInput } from '../../src/protocol/code-rename.js'
import { 只读模式该拦 } from '../../src/protocol/operations.js'

const base = { sessionId: 'workspace', path: 'analysis.py', version: '0'.repeat(64), text: 'total = 2', line: 1, column: 2, name: 'amount' }

it('bounds the identifier and source data and registers preview as a subprocess operation', () => {
  expect(CodeRenameInput.safeParse(base).success).toBe(true)
  expect(CodeRenameInput.safeParse({ ...base, name: '_分数' }).success).toBe(true)
  expect(CodeRenameInput.safeParse({ ...base, name: 'renamed; print(2)' }).success).toBe(false)
  expect(CodeRenameInput.safeParse({ ...base, version: undefined }).success).toBe(false)
  expect(只读模式该拦('previewCodeRename')).toBe(true)
})

it('rejects a stale saved version before launching Jedi', async () => {
  const root = await mkdtemp(join(tmpdir(), 'ecoai-code-rename-'))
  try {
    await writeFile(join(root, base.path), base.text)
    await expect(previewPythonRename(root, base, join(root, 'missing-python'))).rejects.toMatchObject({ reason: 'changed' })
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
