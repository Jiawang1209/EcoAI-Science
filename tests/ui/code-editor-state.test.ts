import { describe, expect, it, vi } from 'vitest'
import type { Cell } from '../../src/protocol/notebook-cells.js'
import { createCodeEditorStore, editorDocumentPath, editorSearchRoot, type EditorScope, type EditorServices } from '../../src/ui/state/code-editor.js'

const scope: EditorScope = { key: 'session-a', sessionId: 'session-a', kind: 'native', owner: { sessionId: 'session-a' }, label: '本机' }
const services = (): EditorServices => ({
  read: vi.fn(async () => ({ path: '/work/a.py', text: 'x = 1\n', version: 'v1' })),
  save: vi.fn(async () => ({ path: '/work/a.py', version: 'v2', bytes: 6 })),
  run: vi.fn(async () => ({ cellId: 'cell-a' })),
})
function deferred<T>() { let resolve!: (v: T) => void; const promise = new Promise<T>(r => { resolve = r }); return { promise, resolve } }

describe('conversation code document lifecycle', () => {
  it('relocates clean scripts and protects edits when another file reuses the original path', async () => {
    const store = createCodeEditorStore(services())
    const id = await store.openFile(scope, 'a.py')
    store.prepareRelocation(undefined, '/work')(() => '/results/a.py')
    store.edit(id, 'x = 2')
    expect(() => store.prepareRelocation(undefined, '/results')).toThrow('请先保存脚本')
    expect(() => store.prepareRelocation('other-server', '/results')).not.toThrow()
    expect(await store.openFile(scope, 'a.py')).not.toBe(id)
    expect(store.$documents.get()[id]).toMatchObject({path: '/results/a.py', text: 'x = 2'})
  })

  it('keeps local search relative when analysis scripts have absolute file identities', () => {
    expect(editorSearchRoot({...scope, cwd:'/private/workspace'})).toBe('')
    expect(editorSearchRoot({...scope, owner:{connectionId:'remote'}, cwd:'/home/team'})).toBe('/home/team')
  })

  it('preserves canonical document paths and anchors remote relative drafts to their session cwd', () => {
    expect(editorDocumentPath(scope, '/work/a.py')).toBe('/work/a.py')
    expect(editorDocumentPath(scope, 'C:/project/a.py')).toBe('C:/project/a.py')
    const remote = { ...scope, owner: { connectionId: 'remote' }, cwd: '/home/research/project' }
    expect(editorDocumentPath(remote, '/tmp/other.py')).toBe('/tmp/other.py')
    expect(editorDocumentPath(remote, 'analysis.py')).toBe('/home/research/project/analysis.py')
  })
  it('reopening a source retains edits and scopes drafts to their original session', () => {
    const store = createCodeEditorStore(services())
    const id = store.openSource(scope, 'message-1:block-1', 'x = 1', 'python')
    store.edit(id, 'x = 2')
    expect(store.openSource(scope, 'message-1:block-1', 'x = 1', 'python')).toBe(id)
    expect(store.current(scope.key)?.text).toBe('x = 2')
    store.openSource({ ...scope, key: 'session-b', sessionId: 'session-b', owner: { sessionId: 'session-b' } }, 'message-1:block-1', 'x = 1', 'python')
    expect(store.current(scope.key)?.text).toBe('x = 2')
    expect(store.current('session-b')?.text).toBe('x = 1')
  })

  it('updates only the saved baseline when saving completes after further edits', async () => {
    const api = services(), pending = deferred<{ path: string; version: string; bytes: number }>()
    api.save = vi.fn(() => pending.promise)
    const store = createCodeEditorStore(api), id = await store.openFile(scope, 'a.py')
    store.edit(id, 'x = 2\n')
    const saving = store.save(id)
    store.edit(id, 'x = 3\n')
    pending.resolve({ path: '/work/a.py', version: 'v2', bytes: 6 })
    await saving
    expect(store.current(scope.key)).toMatchObject({ text: 'x = 3\n', savedText: 'x = 2\n', version: 'v2', saving: false })
    expect(api.save).toHaveBeenCalledWith(scope, '/work/a.py', 'x = 2\n', 'v1')
  })

  it('preserves the dirty document and version when disk save conflicts', async () => {
    const api = services(); api.save = vi.fn(async () => { throw new Error('文件已在外部修改') })
    const store = createCodeEditorStore(api), id = await store.openFile(scope, 'a.py')
    store.edit(id, 'new text')
    await expect(store.save(id)).rejects.toThrow('外部修改')
    expect(store.current(scope.key)).toMatchObject({ text: 'new text', savedText: 'x = 1\n', version: 'v1', saving: false, error: '文件已在外部修改' })
  })

  it('uses create-only semantics for conversation drafts and requires a save path', async () => {
    const api = services(), store = createCodeEditorStore(api), id = store.openSource(scope, 'code-1', 'print(42)', 'python')
    await expect(store.save(id)).rejects.toThrow()
    expect(api.save).not.toHaveBeenCalled()
    await store.save(id, 'analysis.py')
    expect(api.save).toHaveBeenCalledWith(scope, 'analysis.py', 'print(42)', null)
  })

  it('only links a whole saved script to its analysis evidence', async () => {
    const api = services(), store = createCodeEditorStore(api)
    const id = await store.openFile(scope, 'a.py')
    const doc = store.current(scope.key)!
    await store.run(id)
    expect(api.run).toHaveBeenLastCalledWith(scope, 'python', doc.text, undefined, undefined, {inputPaths:[doc.path]})
    store.edit(id,'print(2)')
    await store.run(id)
    expect(api.run).toHaveBeenLastCalledWith(scope, 'python', 'print(2)', undefined, undefined, {previewOnly:true})
  })

  it('runs only selected code in the original session and preserves the exact executed snapshot', async () => {
    const api = services(), store = createCodeEditorStore(api), id = store.openSource(scope, 'c', 'x = 1\nprint(x)', 'python')
    await store.run(id, { from: 6, to: 14, text: 'print(x)' })
    expect(api.run).toHaveBeenCalledWith(scope, 'python', 'print(x)', undefined, undefined, {previewOnly:true})
    expect(store.current(scope.key)?.lastRun).toMatchObject({ cellId: 'cell-a', code: 'print(x)', snapshot: 'x = 1\nprint(x)', selection: true })
    store.edit(id, 'x = 2\nprint(x)')
    expect(store.current(scope.key)?.lastRun?.snapshot).toBe('x = 1\nprint(x)')
  })

  it('reveals the exact script run without overwriting a changed draft or exposing it in another scope', async () => {
    const api = services(), store = createCodeEditorStore(api)
    const source = '# header\r\nx = 1\r\nmissing()'
    const code = 'x = 1\r\nmissing()'
    const id = store.openSource(scope, 'source', source, 'python')
    const cell: Cell & { language: 'python' } = {
      id: 'cell-a', n: 1, who: 'you', language: 'python', languageKnown: true, status: 'error', code,
      outputs: [{ type: 'kernelOutput', id: 'err', kernelInstanceId: 'kernel', kernelRevision: 1,
        output: { kind: 'error', ename: 'NameError', evalue: "name 'missing' is not defined", traceback: ['Cell In[1], line 2'] } }],
    }
    await store.run(id, { from: 9, to: 24, fromLine: 2, text: code })
    expect(store.openExecutionSource(scope, cell)).toBe(id)
    expect(store.$location.get()).toEqual({ documentId: id, line: 3, column: 0 })
    store.edit(id, 'new draft')
    const snapshot = store.openExecutionSource(scope, cell)
    expect(snapshot).not.toBe(id)
    expect(store.current(scope.key)).toMatchObject({ text: source, executionSnapshot: cell.id })
    expect(store.openExecutionSource(scope, cell)).toBe(snapshot)
    expect(store.$documents.get()[id]?.text).toBe('new draft')
    store.edit(snapshot, 'modified snapshot')
    expect(store.openExecutionSource(scope, cell)).not.toBe(snapshot)
    expect(store.$documents.get()[snapshot]?.text).toBe('modified snapshot')
    const other = { ...scope, key: 'session-b', sessionId: 'session-b' }
    store.openExecutionSource(other, cell)
    expect(store.current(other.key)?.text).toBe(code)
    expect(store.$location.get()?.line).toBe(2)
    expect(api.run).toHaveBeenCalledTimes(1)
    expect(api.save).not.toHaveBeenCalled()
  })

  it('binds a chat repair to the failed script and refuses to overwrite a newer edit', async () => {
    const api = services(), store = createCodeEditorStore(api)
    const id = store.openSource(scope, 'source', 'print(missing)', 'python')
    await store.run(id)
    const cell = {
      id: 'cell-a', n: 1, who: 'you', language: 'python', languageKnown: true, status: 'error',
      code: 'print(missing)', outputs: [],
    } satisfies Cell
    const target = store.executionRepairDraft(scope, cell)
    expect(target).toMatchObject({ draft: { id }, from: 0, create: false })
    store.edit(id, 'print(123)')
    expect(() => store.updateRepairDraft(target!.draft, 'print(42)')).toThrow('修复期间脚本已变化')
    expect(store.executionRepairDraft(scope, cell)).toBeUndefined()
    expect(store.current(scope.key)?.text).toBe('print(123)')
    expect(api.run).toHaveBeenCalledTimes(1)
    expect(api.save).not.toHaveBeenCalled()
  })

  it('does not reduce several selections to the main range for running or sending to chat', async () => {
    const api = services(), store = createCodeEditorStore(api)
    const id = store.openSource(scope, 'c', 'x = 1\nprint(x)', 'python')
    const multiple = { from: 0, to: 1, text: 'x', rangeCount: 2 }
    store.setSelection(id, multiple)
    await expect(store.run(id, multiple)).rejects.toThrow('只保留一个光标或选区')
    expect(() => store.prepareEdit(id, 'example.py')).toThrow('只保留一个光标或选区')
    expect(api.run).not.toHaveBeenCalled()
    expect(store.$editRequests.get()).toHaveLength(0)
    expect(store.current(scope.key)?.lastRun).toBeUndefined()
  })

  it('does not route shell snippets or non-native sessions into a Python kernel', async () => {
    const api = services(), store = createCodeEditorStore(api)
    const shell = store.openSource(scope, 'sh', 'echo hello', 'bash')
    await expect(store.run(shell)).rejects.toThrow()
    const terminal = store.openSource({ ...scope, key: 'terminal', kind: 'pty' }, 'py', 'print(1)', 'python')
    await expect(store.run(terminal)).rejects.toThrow()
    expect(api.run).not.toHaveBeenCalled()
  })

  it('runs R code through the R kernel without coercing the language', async () => {
    const api = services(), store = createCodeEditorStore(api)
    const id = store.openSource(scope, 'r', 'print(42)', 'r')
    await store.run(id)
    expect(api.run).toHaveBeenCalledWith(scope, 'R', 'print(42)')
    expect(store.current(scope.key)?.lastRun?.language).toBe('R')
  })

  it('a delayed file open cannot replace a more recent source selection', async () => {
    const api = services(), pending = deferred<{ path: string; text: string; version: string }>(); api.read = vi.fn(() => pending.promise)
    const store = createCodeEditorStore(api), opening = store.openFile(scope, 'a.py')
    const latest = store.openSource(scope, 'new', 'print(2)', 'python')
    pending.resolve({ path: '/work/a.py', text: 'print(1)', version: 'v1' })
    await opening
    expect(store.current(scope.key)?.id).toBe(latest)
  })

  it('explicit reload resolves a conflict but never overwrites edits made while reading', async () => {
    const api = services(), store = createCodeEditorStore(api), id = await store.openFile(scope, 'a.py')
    store.edit(id, 'unsaved')
    api.read = vi.fn(async () => ({ path: '/work/a.py', text: 'external', version: 'external-version' }))
    await store.reload(id)
    expect(store.current(scope.key)).toMatchObject({ text: 'external', savedText: 'external', version: 'external-version' })
    const pending = deferred<{ path: string; text: string; version: string }>()
    api.read = vi.fn(() => pending.promise)
    const reloading = store.reload(id)
    store.edit(id, 'new edit')
    pending.resolve({ path: '/work/a.py', text: 'older disk', version: 'older' })
    await expect(reloading).rejects.toThrow()
    expect(store.current(scope.key)?.text).toBe('new edit')
  })

  it('refreshes the editor revision for a clean externally changed file', async () => {
    const api = services(), store = createCodeEditorStore(api), id = await store.openFile(scope, 'a.py')
    api.read = vi.fn(async () => ({ path: '/work/a.py', text: 'external', version: 'v2' }))
    await store.openFile(scope, 'a.py')
    expect(store.current(scope.key)).toMatchObject({ id, text: 'external', reloadRevision: 1 })
  })

  it('an older file read cannot replace a save completed while it was reading', async () => {
    const api = services(), store = createCodeEditorStore(api), id = await store.openFile(scope, 'a.py')
    const pending = deferred<{ path: string; text: string; version: string }>(); api.read = vi.fn(() => pending.promise)
    const opening = store.openFile(scope, 'a.py')
    store.edit(id, 'x = 2\n'); await store.save(id)
    pending.resolve({ path: '/work/a.py', text: 'x = 1\n', version: 'v1' })
    await opening
    expect(store.current(scope.key)).toMatchObject({ text: 'x = 2\n', savedText: 'x = 2\n', version: 'v2' })
  })

  it('reload cannot undo a completed save even when the draft text did not change during the read', async () => {
    const api = services(), store = createCodeEditorStore(api), id = await store.openFile(scope, 'a.py')
    store.edit(id, 'x = 2\n')
    const pending = deferred<{ path: string; text: string; version: string }>(); api.read = vi.fn(() => pending.promise)
    const reloading = store.reload(id)
    await store.save(id)
    pending.resolve({ path: '/work/a.py', text: 'x = 1\n', version: 'v1' })
    await expect(reloading).rejects.toThrow()
    expect(store.current(scope.key)).toMatchObject({ text: 'x = 2\n', savedText: 'x = 2\n', version: 'v2' })
  })
})

it('rechecks related drafts after disk reads and applies a workspace rename without saving', async () => {
  const api = services()
  const main = { path: '/work/a.py', version: 'va', text: 'from b import original\n' }
  const helper = { path: '/work/b.py', version: 'vb', text: 'def original(): return 1\n' }
  api.read = vi.fn(async (_scope, path) => path === main.path ? main : helper)
  const store = createCodeEditorStore(api)
  const helperId = await store.openFile(scope, helper.path)
  const mainId = await store.openFile(scope, main.path)
  const source = store.current(scope.key)!
  const changes = [
    { path: main.path, version: main.version, before: main.text, after: 'from b import renamed\n' },
    { path: helper.path, version: helper.version, before: helper.text, after: 'def renamed(): return 1\n' },
  ]

  const pending = deferred<typeof helper>()
  api.read = vi.fn(async (_scope, path) => path === main.path ? main : pending.promise)
  const commit = vi.fn((change: typeof changes[number] | undefined) => store.edit(mainId, change!.after))
  const applying = store.applyWorkspaceRename(source, changes, commit)
  store.edit(helperId, '# more recent draft')
  pending.resolve(helper)
  await expect(applying).rejects.toThrow('草稿已变化')
  expect(commit).not.toHaveBeenCalled()
  expect(store.$documents.get()[helperId]?.text).toBe('# more recent draft')

  store.edit(helperId, helper.text)
  await store.applyWorkspaceRename(source, changes, commit)
  expect(store.current(scope.key)?.text).toBe(changes[0]!.after)
  expect(store.$documents.get()[helperId]).toMatchObject({ text: changes[1]!.after, savedText: helper.text, version: helper.version })
  expect(api.save).not.toHaveBeenCalled()
})

it('uses an explicitly reviewed disk version only while both the draft and disk still match', async () => {
  const api = services()
  const store = createCodeEditorStore(api)
  const id = await store.openFile(scope, '/work/a.py')
  store.edit(id, 'unsaved draft')
  const draft = store.current(scope.key)!
  const disk = { path: '/work/a.py', text: 'external source', version: 'v2' }
  const commit = vi.fn((_before: string, after: string) => store.edit(id, after))
  api.read = vi.fn(async () => ({ ...disk, version: 'v3' }))
  await expect(store.adoptDiskVersion(draft, disk, commit)).rejects.toThrow('请重新对比')
  expect(commit).not.toHaveBeenCalled()

  const pending = deferred<typeof disk>()
  api.read = vi.fn(() => pending.promise)
  const adopting = store.adoptDiskVersion(draft, disk, commit)
  store.edit(id, 'more recent draft')
  pending.resolve(disk)
  await expect(adopting).rejects.toThrow('请重新对比')
  expect(commit).not.toHaveBeenCalled()
  expect(store.current(scope.key)?.text).toBe('more recent draft')

  await store.adoptDiskVersion(store.current(scope.key)!, disk, commit)
  expect(commit).toHaveBeenCalledWith('more recent draft', disk.text)
  expect(store.current(scope.key)).toMatchObject({ text: disk.text, savedText: disk.text, version: disk.version })
  expect(api.save).not.toHaveBeenCalled()
})

it('activates only same-scope drafts and keeps a delayed disk read from changing the selected tab', async () => {
  const api = services()
  const store = createCodeEditorStore(api)
  const first = store.openSource(scope, 'guide', 'draft one', 'python')
  const second = store.openSource(scope, 'analysis', 'draft two', 'python')
  const other = store.openSource({ ...scope, key: 'other-session' }, 'script', 'other scope', 'python')
  const pending = deferred<{ path: string; text: string; version: string }>()
  api.read = vi.fn(() => pending.promise)
  const opening = store.openFile(scope, 'another.py')
  store.activateDocument(scope.key, first)
  store.activateDocument(scope.key, other)
  pending.resolve({ path: '/work/another.py', version: 'v1', text: 'disk' })
  await opening
  expect(store.current(scope.key)).toMatchObject({ id: first, text: 'draft one' })
  expect(store.$documents.get()[second]?.text).toBe('draft two')
})

it('bounds editor zoom and leaves the current document snapshot untouched', () => {
  const store = createCodeEditorStore(services())
  const id = store.openSource(scope, 'zoom-draft', 'print(1)', 'python')
  const before = store.$documents.get()[id]
  for (let step = 0; step < 20; step++) store.adjustEditorZoom('increase')
  expect(store.$editorZoom.get()).toBe(10)
  for (let step = 0; step < 20; step++) store.adjustEditorZoom('decrease')
  expect(store.$editorZoom.get()).toBe(-3)
  store.adjustEditorZoom('reset')
  expect(store.$editorZoom.get()).toBe(0)
  expect(store.$documents.get()[id]).toBe(before)
})

it('prepares an edit for the referenced source and rejects a stale range even when another document is active', () => {
  const store = createCodeEditorStore(services())
  const id = store.openSource(scope, 'original', 'x = 1\r\nprint(x)\r\n', 'python')
  const other = store.openSource(scope, 'unrelated', 'print("unrelated")\n', 'python')
  const quote = {
    id: 'd8cd71f2-cd23-4715-825c-5d35cd826ccc', text: 'print(x)',
    source: {kind: 'script' as const, label: 'original.py · L2', sessionId: 'session-a', documentId: id, from: 6, to: 14, line: 2, column: 0},
  }
  const prompt = store.prepareReferencedEdit(scope.key, quote, '把这一行改成 print(x + 1)')
  const request = store.$editRequests.get().at(-1)!
  expect(request).toMatchObject({documentId: id, source: 'reference', referenceQuote: quote})
  expect(prompt).toContain('内容为替换选区的代码')
  expect(prompt).not.toContain('unrelated')
  expect(store.current(scope.key)?.id).toBe(other)
  store.edit(id, 'x = 1\r\nprint(y)\r\n')
  expect(() => store.prepareReferencedEdit(scope.key, quote, '修改这一行')).toThrow('选区已变化')
  expect(() => store.prepareReferencedEdit('another-scope', quote, '修改这一行')).toThrow('原会话已变化')
})

it('only sends a verified version for saved whole remote Python scripts',async()=>{
  const api=services(),store=createCodeEditorStore(api)
  const remote={...scope,owner:{connectionId:'server'},cwd:'/work'}
  const id=await store.openFile(remote,'a.py')
  await store.run(id)
  await store.run(id,{from:0,to:1,text:'x'})
  await store.run(id,undefined,undefined,'prior-cell')
  store.edit(id,'x = 7')
  await store.run(id)
  expect(vi.mocked(api.run).mock.calls.map(call=>call[5])).toEqual([
    {inputPaths:['/work/a.py'],scriptVersion:'v1'},{previewOnly:true},{inputPaths:['/work/a.py']},{previewOnly:true},
  ])
})

it('only opts into a batched save when rerunning an existing remote Python file',async()=>{
  const api=services(),store=createCodeEditorStore(api)
  const remote={...scope,owner:{connectionId:'server'},cwd:'/work'}
  const id=await store.openFile(remote,'a.py')
  store.edit(id,'x = 2')
  await store.save(id,undefined,true)
  expect(api.save).toHaveBeenCalledWith(remote,'/work/a.py','x = 2','v1',scope.sessionId)
  store.edit(id,'x = 3')
  await store.save(id)
  expect(api.save).toHaveBeenLastCalledWith(remote,'/work/a.py','x = 3','v2')
})
