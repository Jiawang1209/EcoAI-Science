import { expect, it, vi } from 'vitest'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createWorkbenchBackend } from '../../src/workbench/backend.js'
import { WorkbenchServer } from '../../src/workbench/server.js'
import { memoryCredentials } from '../helpers/credentials.js'

// Run the real catalog first, then model a concurrent filesystem replacement at
// its return boundary. Never replace SDK discovery or its returned skill paths.
const scan = vi.hoisted(() => ({ afterLookup: undefined as (() => void) | undefined, calls: 0 }))
vi.mock('@earendil-works/pi-coding-agent', async importOriginal => {
  const sdk = await importOriginal<typeof import('@earendil-works/pi-coding-agent')>()
  return { ...sdk, loadSkills: (...args: Parameters<typeof sdk.loadSkills>) => {
    scan.calls++
    const result = sdk.loadSkills(...args)
    const after = scan.afterLookup
    scan.afterLookup = undefined
    after?.()
    return result
  } }
})

const manifest = (body: string) => `---\nname: pkg\ndescription: Private fixture\n---\n${body}\n`
const hash = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex')
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'ecoai-skill-revalidation-'))
  const global = join(root, 'global'), builtin = join(root, 'builtin')
  const group = join(global, 'group'), pkg = join(group, 'pkg'), filePath = join(pkg, 'SKILL.md')
  const outsideGroup = join(root, 'outside-global', 'group'), outsidePkg = join(outsideGroup, 'pkg')
  mkdirSync(pkg, { recursive: true }); mkdirSync(builtin); mkdirSync(outsidePkg, { recursive: true })
  writeFileSync(filePath, manifest('original package'))
  writeFileSync(join(pkg, 'safe.md'), 'original reference')
  writeFileSync(join(outsidePkg, 'SKILL.md'), manifest('outside configured roots'))
  writeFileSync(join(outsidePkg, 'outside-only.md'), 'outside reference')
  const dispose: (() => unknown)[] = []
  const backend = createWorkbenchBackend({
    projects: {} as never, projectStore: {} as never, sessions: {} as never, runs: {} as never,
    registry: { agents: {} }, credentials: memoryCredentials(),
    events: { onAnyUpdate: () => () => {}, on回合收尾: () => () => {} } as never,
    scratchRoot: join(root, 'scratch'), skills: { 全局目录: global, 自带目录: builtin },
    注册收摊: f => dispose.push(f),
  })
  const before = { original: hash(filePath), outside: hash(join(outsidePkg, 'SKILL.md')) }
  let originalPath = filePath
  const record: Record<string, unknown> = { root, before }
  return {
    root, global, filePath, group, pkg, outsideGroup, outsidePkg, record,
    server: new WorkbenchServer(backend),
    swap(kind: 'root' | 'ancestor') {
      const from = kind === 'root' ? global : group, saved = join(root, `saved-${kind}`)
      renameSync(from, saved)
      symlinkSync(kind === 'root' ? join(root, 'outside-global') : outsideGroup, from, process.platform === 'win32' ? 'junction' : 'dir')
      originalPath = kind === 'root' ? join(saved, 'group', 'pkg', 'SKILL.md') : join(saved, 'pkg', 'SKILL.md')
    },
    async cleanup(label: string) {
      scan.afterLookup = undefined
      try {
        record.after = { original: hash(originalPath), outside: hash(join(outsidePkg, 'SKILL.md')) }
        expect(record.after).toEqual(before)
      } finally {
        await Promise.allSettled(dispose.map(async f => f()))
        rmSync(root, { recursive: true, force: true })
        record.rootExistsAfterCleanup = existsSync(root)
        const evidence = process.env.ECOAI_SKILL_REVALIDATION_EVIDENCE
        if (evidence) {
          mkdirSync(evidence, { recursive: true })
          writeFileSync(join(evidence, `${label}.json`), JSON.stringify(record, null, 2))
        }
      }
    },
  }
}

for (const kind of ['root', 'ancestor'] as const) {
  for (const method of ['readInstalledSkillFile', 'listInstalledSkillFiles'] as const) {
    it(`rejects ${kind} replacement after real discovery for ${method}`, async () => {
      const f = fixture(), calls = scan.calls
      try {
        scan.afterLookup = () => f.swap(kind)
        const response = await f.server.handle(method, { filePath: f.filePath, ...(method === 'readInstalledSkillFile' ? { path: 'SKILL.md' } : {}) })
        f.record.response = response
        expect(scan.calls - calls).toBe(1)
        expect(response).toMatchObject({ ok: false, error: { code: 'invalid_request' } })
      } finally { await f.cleanup(`${kind}-${method}`) }
    })
  }
  it(`rejects an existing ${kind} link before discovery`, async () => {
    const f = fixture(), calls = scan.calls
    try {
      f.swap(kind)
      f.record.response = await f.server.handle('readInstalledSkillFile', { filePath: f.filePath, path: 'SKILL.md' })
      expect(f.record.response).toMatchObject({ ok: false, error: { code: 'invalid_request' } })
      expect(scan.calls).toBe(calls)
    } finally { await f.cleanup(`static-${kind}`) }
  })
}

it('keeps ordinary nested and legacy root manifests readable and listable', async () => {
  const f = fixture()
  try {
    const legacy = join(f.global, 'legacy.md')
    writeFileSync(legacy, '---\nname: legacy\ndescription: Legacy\n---\nlegacy body')
    for (const [filePath, path, text] of [[f.filePath, 'SKILL.md', 'original package'], [legacy, 'legacy.md', 'legacy body']] as const) {
      expect(await f.server.handle('readInstalledSkillFile', { filePath, path })).toMatchObject({ ok: true, data: { text: expect.stringContaining(text) } })
      expect(await f.server.handle('listInstalledSkillFiles', { filePath })).toMatchObject({ ok: true, data: { files: expect.arrayContaining([expect.objectContaining({ path })]) } })
    }
  } finally { await f.cleanup('ordinary-and-legacy') }
})

it('retains the manifest leaf-link guard after discovery', async () => {
  const f = fixture()
  try {
    scan.afterLookup = () => {
      renameSync(f.filePath, join(f.pkg, 'saved.md'))
      symlinkSync(join(f.outsidePkg, 'SKILL.md'), f.filePath)
    }
    f.record.response = await f.server.handle('readInstalledSkillFile', { filePath: f.filePath, path: 'SKILL.md' })
    expect(f.record.response).toMatchObject({ ok: false, error: { code: 'invalid_request' } })
  } finally {
    // Restore the original fixture for the independent content-preservation check.
    rmSync(f.filePath, { force: true }); renameSync(join(f.pkg, 'saved.md'), f.filePath)
    await f.cleanup('leaf-link')
  }
})
