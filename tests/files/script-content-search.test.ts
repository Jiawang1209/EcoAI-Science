import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { expect, it } from 'vitest'
import { searchLocalScriptContent } from '../../src/files/script-content-search.js'
import { findScriptText, scriptContentRequest, scriptQueryPattern } from '../../src/protocol/script-content-search.js'

it('matches literal punctuation across CRLF lines at UTF-16 cursor positions', () => {
  const hits = findScriptText('header\r\n🌱 TRIAL[4]\r\ntrial44\r\ntrial[4]', scriptQueryPattern('trial[4]'), 100)
  expect(hits).toEqual([
    { line: 2, column: 3, snippet: '🌱 TRIAL[4]' },
    { line: 4, column: 0, snippet: 'trial[4]' },
  ])
  expect(scriptContentRequest.safeParse({ sessionId: 'editor', query: ' trial ' }).success).toBe(true)
  expect(scriptContentRequest.safeParse({ sessionId: 'editor', projectId: 'other', query: 'trial' }).success).toBe(false)
})

it('stays in the workspace, skips hidden and vendored trees, and excludes open files before the match cap', async () => {
  const home = await mkdtemp(join(tmpdir(), 'ecoai-script-content-'))
  try {
    const root = join(home, 'workspace')
    const write = async (path: string, text: string) => {
      const target = join(root, path)
      await mkdir(dirname(target), { recursive: true })
      await writeFile(target, text)
    }
    await write('open.py', 'trial\n'.repeat(120))
    await write('analysis/disk.R', '# heading\r\nTRIAL <- 1\r\n')
    await write('vendor/package.py', 'trial')
    await write('.hidden/notes.py', 'trial')
    await write('sample.csv', 'trial')
    const outside = join(home, 'external.py')
    await writeFile(outside, 'trial')
    if (process.platform !== 'win32') await symlink(outside, join(root, 'external-link.py'))
    const full = await searchLocalScriptContent(root, 'trial')
    expect(full.matches).toHaveLength(100)
    expect(full.incomplete).toBe(true)
    const result = await searchLocalScriptContent(root, 'trial', [full.workspace + '/open.py'])
    expect(result.matches).toEqual([{ path: 'analysis/disk.R', line: 2, column: 0, snippet: 'TRIAL <- 1' }])
    expect(result.incomplete).toBe(false)
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})
