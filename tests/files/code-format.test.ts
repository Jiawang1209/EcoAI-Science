import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { formatEditorScript } from '../../src/files/code-format.js'
import { SCRIPT_FORMAT_MAX_LENGTH, ScriptFormatInput } from '../../src/protocol/code-format.js'
import { 只读模式该拦, OPERATIONS } from '../../src/protocol/operations.js'

describe('local script formatting preview', () => {
  it('restricts the request to bounded Python or R source and disallows process launches in read-only mode', () => {
    const input = { sessionId: 'session', language: 'python', text: 'value=1\n' }
    expect(ScriptFormatInput.safeParse(input).success).toBe(true)
    expect(ScriptFormatInput.safeParse({ ...input, command: 'another program' }).success).toBe(false)
    expect(ScriptFormatInput.safeParse({ ...input, language: 'bash' }).success).toBe(false)
    expect(ScriptFormatInput.safeParse({ ...input, text: 'x'.repeat(SCRIPT_FORMAT_MAX_LENGTH + 1) }).success).toBe(false)
    expect(OPERATIONS.previewScriptFormat.mutating).toBe(false)
    expect(只读模式该拦('previewScriptFormat')).toBe(true)
  })

  it('reports a missing executable and passes through a blank draft', async () => {
    const absent = join(tmpdir(), 'missing-dawn-formatter', 'R')
    await expect(formatEditorScript('R', 'value<-1', absent)).rejects.toMatchObject({ reason: 'missing', formatter: 'styler' })
    await expect(formatEditorScript('R', ' \r\n', absent)).resolves.toEqual({ formatter: 'styler', text: ' \r\n' })
  })
})
