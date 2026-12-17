import { describe, expect, it } from 'vitest'
import { InlineCodeRequest, INLINE_PREFIX_LENGTH } from '../../src/protocol/code-inline.js'
import { 只读模式该拦 } from '../../src/protocol/operations.js'
import { inlineCodeText } from '../../src/workbench/inline-code.js'

describe('inline code suggestion boundaries', () => {
  const context = { sessionId: 'session', requestId: '50f84c28-1516-4027-9323-242933d3d1eb', language: 'python', prefix: 'total = ', suffix: '\nprint(total)' }

  it('accepts only bounded source around the cursor, with no arbitrary model input or tool payload', () => {
    expect(InlineCodeRequest.safeParse(context).success).toBe(true)
    expect(InlineCodeRequest.safeParse({ ...context, prefix: 'x'.repeat(INLINE_PREFIX_LENGTH + 1) }).success).toBe(false)
    expect(InlineCodeRequest.safeParse({ ...context, context: 'other text' }).success).toBe(false)
    expect(InlineCodeRequest.safeParse({ ...context, requestId: 'unknown' }).success).toBe(false)
    expect(只读模式该拦('suggestInlineCode')).toBe(true)
    expect(只读模式该拦('cancelInlineCodeSuggestion')).toBe(true)
  })

  it('keeps the missing characters, including leading space, and rejects repeated or oversized replies', () => {
    expect(inlineCodeText(' 25\r\nmore source', '')).toBe(' 25')
    expect(inlineCodeText('```R\r\n  sum(c(1, 2))\r\n```', '')).toBe('  sum(c(1, 2))')
    expect(inlineCodeText('42', '42\nprint(total)')).toBe('')
    expect(inlineCodeText('\n', '')).toBe('')
    expect(inlineCodeText('x'.repeat(501), '')).toBe('')
  })
})
