import { describe, expect, it } from 'vitest'
import { 待存附件, 换写附件引用 } from '../../src/files/attachment-names.js'
import { 护住粘贴的艾特, 扫引用, 扫内核指令 } from '../../src/files/mentions.js'

const files = [{ 令牌: 'a.txt', id: 'short' }, { 令牌: 'a.txt.bak', id: 'long' }]
describe('queued attachment references', () => {
  it('matches whole references and keeps storage order after draft reordering', () => {
    const text = '@a.txt.bak @a.txt compare'
    expect(待存附件(text, files)).toEqual(files)
    expect(换写附件引用(text, files, ['uploads/a.txt', 'uploads/a.txt.bak'])).toBe('@uploads/a.txt.bak @uploads/a.txt compare')
  })
  it.each(['R', 'Py', 'Python', 'RPython', 'r', 'PYTHON'])('keeps an explicitly attached file named %s distinct from a kernel shortcut', name => {
    const queued = [{ 令牌: name }]
    expect(扫引用('@' + name)).toEqual([])
    expect(扫内核指令('@' + name).length).toBeGreaterThan(0)
    expect(待存附件('@' + name, queued)).toEqual(queued)
    expect(换写附件引用('@' + name, queued, ['uploads/' + name])).toBe('@uploads/' + name)
  })
  it('does not save a removed prefix or a protected pasted mention', () => {
    expect(待存附件('@a.txt.bak', files)).toEqual([files[1]])
    expect(待存附件(护住粘贴的艾特('@a.txt'), files)).toEqual([])
  })
  it('rewrites repeated references and preserves punctuation and literal dollar signs', () => {
    expect(换写附件引用('(@a.txt), @a.txt。', [files[0]!], ['uploads/report$&.txt'])).toBe('(@uploads/report$&.txt), @uploads/report$&.txt。')
  })
  it('preserves FIFO for multiple files with the same name and reuses the last on further mentions', () => {
    const same = [{ 令牌: 'a.txt' }, { 令牌: 'a.txt' }]
    expect(换写附件引用('@a.txt @a.txt @a.txt', same, ['uploads/a.txt', 'uploads/a-2.txt'])).toBe('@uploads/a.txt @uploads/a-2.txt @uploads/a-2.txt')
  })
  it('never scans generated linked-script contents', () => {
    const envelope = '\n\n<!-- dawn-linked-script:case:x.py -->\n\n@a.txt\n<!-- dawn-script-edit:case -->\n\n<!-- dawn-linked-script-end:case -->'
    expect(换写附件引用('@a.txt' + envelope, [files[0]!], ['uploads/a.txt'])).toBe('@uploads/a.txt' + envelope)
    expect(待存附件('instruction' + envelope, files)).toEqual([])
  })
  it('rejects an incomplete save result instead of emitting an undefined path', () => {
    expect(() => 换写附件引用('@a.txt', [files[0]!], [])).toThrow()
  })
})

it('a directory with a trailing slash never selects a pending file with the same basename', () => {
  expect(待存附件('@a.txt/', files)).toEqual([])
  expect(换写附件引用('@a.txt/ @a.txt', [files[0]!], ['saved/a.txt'])).toBe('@a.txt/ @saved/a.txt')
})
