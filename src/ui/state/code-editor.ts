import type { CodeRenameChange } from '../../protocol/code-rename.js'
import type { Cell } from '../../protocol/notebook-cells.js'
import type { KernelVariableContext } from '../../protocol/kernel-variable-context.js'
import { atom, computed } from 'nanostores'
import { t, tf } from '../i18n/index.js'
import { isAbsoluteFilePath, relativeFilePath } from '../file-navigation.js'
import { scriptRuntimeIssue } from '../editor-runtime-diagnostic.js'
import type { EditorCodeQuote, KernelPlotQuote } from './selection-quotes.js'
import { plotRedrawSource, plotStyleSignature } from '../plot-redraw.js'
import { isKernelPlotOutput } from '../kernel-plot-model.js'
import { applyProjectBlocks } from '../editor-project-rewrite-model.js'
import { scriptEditDiff, createLinkedScriptEditRequest, createScriptEditRequest, createScriptInsertRequest, pendingScriptEdits, protectScriptEditPrompt, referencedSelection, scriptEditResult, splitLinkedScriptPrompt, type ScriptEditRequest } from '../code-editor-ai.js'

export type CodeOwner = { projectId?: string; sessionId?: string; connectionId?: string }
export interface EditorScope {
  key: string
  owner: CodeOwner
  sessionId?: string | undefined
  kind?: string | undefined
  label: string
  cwd?: string | undefined
}
export interface CodeSelection {
  from: number
  to: number
  text: string
  fromLine?: number
  toLine?: number
  rangeCount?: number
}
export interface EditorExecution {
  documentId: string
  scopeKey?: string
  cellId: string
  language: 'python' | 'R'
  at: number
  elapsedMs: number
  snapshot: string
  code: string
  selection?: { from: number; line: number }
}
export type EditorSplit = readonly [string, string]
export type EditorTabLayout = {
  pinned: readonly string[]
  hidden: readonly string[]
  order: readonly string[]
  split?: EditorSplit | undefined
}
export const EMPTY_EDITOR_TAB_LAYOUT: EditorTabLayout = { pinned: [], hidden: [], order: [] }
export function matchesScript(doc: CodeDocument, script: string | undefined): boolean {
  if (!script || !doc.path) return false
  return doc.path === script || doc.workspacePath === script ||
    (!!doc.scope.cwd && relativeFilePath(doc.scope.cwd, doc.path) === script)
}

export interface CodeDocument {
  workspacePath?: string | undefined
  id: string
  scope: EditorScope
  path?: string | undefined
  draftPath?: string | undefined
  text: string
  savedText?: string | undefined
  version: string | null
  language: string
  executionSnapshot?: string
  saving: boolean
  running: boolean
  selection?: CodeSelection | undefined
  error?: string | undefined
  outputOpen: boolean
  reloadRevision?: number
  lastEditLine?: number | undefined
  lastRun?: {
    snapshot: string
    code: string
    selection: boolean
    selectionFrom?: number
    language: 'python' | 'R'
    cellId?: string
    error?: string
  } | undefined
}
export interface ProjectDraftChange { id: string; before: string; after: string }
interface EditorLocation { documentId: string; line: number; column: number }

export interface EditorServices {
  read: (scope: EditorScope, path: string) => Promise<{ path: string; workspaceRelativePath?: string | undefined; text: string; version: string }>
  save: (scope: EditorScope, path: string, text: string, expectedVersion: string | null, runSessionId?: string) => Promise<{ path: string; version: string; bytes: number }>
  run: (scope: EditorScope, language: 'python' | 'R', code: string, guard?: KernelVariableContext, expectedCellId?: string, evidence?: {inputPaths: string[]; scriptVersion?: string} | {previewOnly: true}) => Promise<{ cellId: string }>
}

export function matchesRepairDraft(before: CodeDocument, live?: CodeDocument) {
  return live && live.scope.key === before.scope.key && live.text === before.text && live.path === before.path &&
    live.draftPath === before.draftPath && live.version === before.version && live.language === before.language &&
    live.reloadRevision === before.reloadRevision && live.lastRun === before.lastRun && !live.running && !live.saving
}

export function codeLanguage(language: string): string {
  if (/^(py|python|python3)$/i.test(language)) return 'python'
  if (/^r$/i.test(language)) return 'R'
  return language.toLowerCase() || 'text'
}
export function pathLanguage(path: string): string { return codeLanguage(path.split('.').at(-1) ?? '') }

/** Local search starts at a workspace-relative root. Remote search needs the session directory. */
export function editorSearchRoot(scope: EditorScope): string {
  return scope.owner.connectionId ? scope.cwd ?? '' : ''
}

/** Browser-picked absolute identities stay intact; remote draft paths belong to the session cwd. */
export function editorDocumentPath(scope: EditorScope, path: string): string {
  if (!path || path.includes('\0')) throw new Error(t("请先填写脚本保存路径"))
  if (!scope.owner.connectionId || path.startsWith('/')) return path
  if (!scope.cwd?.startsWith('/')) throw new Error(t("远端工作区路径未知，无法读取交付文件"))
  return `${scope.cwd.replace(/\/+$/, '')}/${path}`
}

/** Owns the live drafts and their file versions for this window. */
export function createCodeEditorStore(services: EditorServices) {
  const $documents = atom<Readonly<Record<string, CodeDocument>>>({})
  const $active = atom<Readonly<Record<string, string>>>({})
  const $tabLayouts = atom<Readonly<Record<string, EditorTabLayout>>>({})
  // One display preference per application window, shared across script documents.
  const $wordWrap = atom(true)
  const $editorZoom = atom(0)
  const $linkedScripts = atom<Readonly<Record<string, { documentId: string; label: string }>>>({})
  const $editRequests = atom<readonly ScriptEditRequest[]>([])
  const $appliedEdits = atom<readonly ScriptEditRequest[]>([])
  const $editPreview = atom<{ request: ScriptEditRequest; code: string } | undefined>()
  const $location = atom<EditorLocation | undefined>()
  // Retain bounded editor snapshots and match their outputs through the transcript cells.
  const $executions = atom<readonly EditorExecution[]>([])
  const executionFor = (scope: EditorScope, cell: Cell) => $executions.get().find(run => run.scopeKey === scope.key &&
    run.cellId === cell.id && run.code === cell.code && run.language === cell.language)
  const $editStatus = computed([$editRequests, $appliedEdits], (pending, applied) => ({ pending, applied }))
  const requests = new Map<string, number>()
  const ticket = (scope: string) => { const n = (requests.get(scope) ?? 0) + 1; requests.set(scope, n); return n }
  const put = (doc: CodeDocument) => $documents.set({ ...$documents.get(), [doc.id]: doc })
  const get = (id: string) => {
    const doc = $documents.get()[id]
    if (!doc) throw new Error(t("代码草稿不存在"))
    return doc
  }
  const patch = (id: string, fields: Partial<CodeDocument>) => put({ ...get(id), ...fields })
  const select = (scope: string, id: string) => $active.set({ ...$active.get(), [scope]: id })
  const message = (error: unknown) => error instanceof Error ? error.message : String(error)
  const editRequest = (requestId: string, scopeKey: string) => {
    const request = $editRequests.get().find(r => r.id === requestId)
    if (!request) throw new Error(t("这次脚本修改请求已失效，请重新带入对话"))
    const doc = get(request.documentId)
    if (request.scopeKey !== scopeKey || doc.scope.key !== scopeKey || doc.scope.sessionId !== request.sessionId) throw new Error(t("这份修改不属于当前脚本会话"))
    return { request, doc }
  }
  const checkEdit = (requestId: string, scopeKey: string) => {
    const { request, doc } = editRequest(requestId, scopeKey)
    if ($active.get()[scopeKey] !== doc.id) throw new Error(t("请先回到这次修改对应的原脚本"))
    if (doc.saving || doc.running) throw new Error(t("脚本正在保存或运行，请稍后应用修改"))
    if (doc.text !== request.baseline) throw new Error(request.source === 'linked' ? t("原脚本草稿已改变，请在对话中重新提出修改要求，避免覆盖后续修改") : t("原脚本草稿已改变，请重新带入对话，避免覆盖后续修改"))
    return { request, doc }
  }
  const linkedScript = (scopeKey: string) => {
    const binding = $linkedScripts.get()[scopeKey]
    if (!binding) return undefined
    const document = $documents.get()[binding.documentId]
    if (!document || document.scope.key !== scopeKey || document.scope.kind !== 'native' || !document.scope.sessionId) return undefined
    return { document, label: document.path ?? (document.draftPath?.trim() || binding.label) }
  }
  return {
    $documents, $active, $tabLayouts, $wordWrap, $editorZoom, $executions, $linkedScripts, $editRequests, $appliedEdits, $editPreview, $editStatus, $location,
    requestLocation(documentId: string, line: number, column = 0) {
      $location.set({ documentId, line, column })
    },
    consumeLocation(location: EditorLocation) {
      if ($location.get() === location) $location.set(undefined)
    },
    linkScript(id: string, label: string) {
      const doc = get(id)
      if (doc.scope.kind !== 'native' || !doc.scope.sessionId) throw new Error(t("当前会话不支持关联脚本"))
      $linkedScripts.set({ ...$linkedScripts.get(), [doc.scope.key]: { documentId: id, label: doc.path ?? label } })
    },
    unlinkScript(scopeKey: string) {
      const next = { ...$linkedScripts.get() }
      delete next[scopeKey]
      $linkedScripts.set(next)
    },
    linkedScript,
    openLinkedScript(scopeKey: string) {
      const linked = linkedScript(scopeKey)
      if (!linked) throw new Error(t("关联的脚本草稿不存在，请重新关联"))
      ticket(scopeKey)
      select(scopeKey, linked.document.id)
    },
    prepareLinkedEdit(scopeKey: string, text: string) {
      // Match actual retained one-shot snapshots, not marker-looking prose in a question.
      const userText = text.replace(/\r\n?/g, '\n')
      for (const ending of userText.matchAll(/<!-- dawn-linked-script-end:[A-Za-z0-9_-]{1,128} -->/g)) {
        if (splitLinkedScriptPrompt(userText.slice(0, ending.index + ending[0].length))) throw new Error(t("请只填写本轮要求，脚本草稿会自动附上"))
      }
      const selected = pendingScriptEdits($editRequests.get(), scopeKey, userText)
      if (selected.length > 1) throw new Error(t("代码修改请求无效"))
      if (selected[0]) return protectScriptEditPrompt(selected[0], text)
      if (!$linkedScripts.get()[scopeKey]) return text
      const linked = linkedScript(scopeKey)
      if (!linked) throw new Error(t("关联的脚本草稿不存在，请重新关联"))
      const doc = linked.document
      if (doc.saving || doc.running) throw new Error(t("脚本正在保存或运行，请稍后带入对话"))
      const request = createLinkedScriptEditRequest(doc, linked.label, text)
      $editRequests.set([...$editRequests.get().slice(-31), request])
      return request.prompt
    },
    prepareReferencedEdit(scopeKey: string, quote: EditorCodeQuote, instruction: string) {
      const doc = get(quote.source.documentId)
      if (doc.scope.key !== scopeKey || doc.scope.sessionId !== quote.source.sessionId) throw new Error(t("代码引用的原会话已变化"))
      if (doc.saving || doc.running) throw new Error(t("脚本正在保存或运行，请稍后带入对话"))
      const selection = referencedSelection(doc, quote.source.from, quote.source.to, quote.text)
      const request = { ...createScriptEditRequest({ ...doc, selection }, doc.path ?? quote.source.label, crypto.randomUUID(), true),
        referenceQuote: quote }
      const prepared = protectScriptEditPrompt(request, instruction + '\n\n' + request.prompt)
      $editRequests.set([...$editRequests.get().slice(-31), request])
      return prepared
    },
    preparePlotEdit(scope: EditorScope, cell: Cell, quote: KernelPlotQuote, instruction: string) {
      if (quote.source.sessionId !== scope.sessionId || quote.source.cellId !== cell.id ||
          !cell.languageKnown || cell.interrupted || cell.status !== 'ok' ||
          !cell.outputs.some(output => output.id === quote.source.outputId && isKernelPlotOutput(output))) return
      const execution = executionFor(scope, cell)
      const doc = execution && $documents.get()[execution.documentId]
      if (!doc || doc.scope.key !== scope.key || doc.scope.sessionId !== scope.sessionId ||
          doc.text !== execution.snapshot || doc.language !== cell.language || doc.running || doc.saving) return
      const from = execution.selection?.from ?? 0
      const selection = referencedSelection(doc, from, from + cell.code.replace(/\r\n/g, '\n').length, cell.code)
      const redraw = plotStyleSignature(cell.code, doc.language) ? plotRedrawSource(cell, quote.source.outputId) : undefined
      const draft = createScriptEditRequest({ ...doc, selection }, doc.path ?? quote.source.label, crypto.randomUUID(), true)
      const request: ScriptEditRequest = {
        ...draft,
        prompt: tf("只修改引用的图形（{0}），保留原始数据和处理步骤。请给出修改建议，等待审阅确认。", quote.source.label) + '\n\n' + draft.prompt,
        referenceQuote: quote,
        ...(redraw ? { redraw } : {}),
      }
      const prepared = protectScriptEditPrompt(request, instruction + '\n\n' + request.prompt)
      $editRequests.set([...$editRequests.get().slice(-31), request])
      return prepared
    },
    prepareEdit(id: string, label: string, cursor?: number) {
      const doc = get(id)
      if (doc.saving || doc.running) throw new Error(t("脚本正在保存或运行，请稍后带入对话"))
      const request = cursor === undefined ? createScriptEditRequest(doc, doc.path ?? label)
        : createScriptInsertRequest(doc, doc.path ?? label, cursor)
      $editRequests.set([...$editRequests.get().filter(r => r.documentId !== id || r.source === 'linked').slice(-31), request])
      $editPreview.set(undefined)
      return request
    },
    reviewEdit(requestId: string, scopeKey: string, code: string, language: string) {
      const { request, doc } = editRequest(requestId, scopeKey)
      if (!['', 'text', 'plain', 'plaintext'].includes(language.toLowerCase()) && codeLanguage(language) !== request.language) throw new Error(t("AI 回复的代码语言与原脚本不一致"))
      ticket(scopeKey)
      select(scopeKey, doc.id)
      $editPreview.set({ request, code })
    },
    returnToEditedDocument(requestId: string, scopeKey: string) {
      const request = $appliedEdits.get().find(r => r.id === requestId)
      if (!request || request.scopeKey !== scopeKey || get(request.documentId).scope.key !== scopeKey) throw new Error(t("这份修改不属于当前脚本会话"))
      ticket(scopeKey)
      select(scopeKey, request.documentId)
    },
    closeEditReview() { $editPreview.set(undefined) },
    editProblem(requestId: string, scopeKey: string) {
      try { checkEdit(requestId, scopeKey); return undefined }
      catch (error) { return message(error) }
    },
    applyEdit(requestId: string, scopeKey: string, code: string, mode: 'document' | 'selection', commit: (before: string, after: string) => void, omitted: readonly number[] = []) {
      const { request, doc } = checkEdit(requestId, scopeKey)
      if ($editPreview.get()?.request.id !== requestId || $editPreview.get()?.code !== code) throw new Error(t("请先查看这份修改的差异"))
      const candidate = scriptEditResult(request, code, mode)
      const after = omitted.length ? applyProjectBlocks({
        before: doc.text, after: candidate, lines: scriptEditDiff(doc.text, candidate),
      }, omitted) : candidate
      if (after === doc.text) throw new Error(t("AI 回复与原脚本相同，没有可应用的修改"))
      commit(doc.text, after)
      if (get(doc.id).text !== after) throw new Error(t("编辑器未应用修改，已保留原请求"))
      $appliedEdits.set([...$appliedEdits.get().slice(-31), request])
      $editRequests.set($editRequests.get().filter(r => r.id !== requestId))
      if (request.source === 'reference' && doc.scope.kind === 'native' && doc.scope.sessionId) this.linkScript(doc.id, request.label)
      $editPreview.set(undefined)
    },
    applyProjectRewrite(scope: string, sources: readonly CodeDocument[], changes: readonly ProjectDraftChange[]) {
      const current = $documents.get()
      const stale = () => new Error(t("项目草稿已变化，请重新生成多脚本改写"))
      const selected = new Map<string, CodeDocument>()
      for (const source of sources) {
        const draft = current[source.id]
        if (!draft || selected.has(source.id) || draft.scope.key !== scope ||
            draft.scope.sessionId !== source.scope.sessionId || draft.path !== source.path ||
            draft.draftPath !== source.draftPath || draft.version !== source.version ||
            draft.reloadRevision !== source.reloadRevision || draft.text !== source.text ||
            draft.running || draft.saving) throw stale()
        selected.set(draft.id, draft)
      }
      const next = { ...current }
      const ids = new Set<string>()
      for (const change of changes) {
        const draft = selected.get(change.id)
        if (!draft || ids.has(change.id) || change.before !== draft.text) throw stale()
        ids.add(change.id)
        if (change.after !== change.before) next[draft.id] = { ...draft, text: change.after, selection: undefined }
      }
      $documents.set(next)
    },
    async applyWorkspaceRename(source: CodeDocument, changes: readonly CodeRenameChange[], commitActive: (change?: CodeRenameChange) => void) {
      const scope = source.scope
      const readFiles = await Promise.all(changes.map(change => services.read(scope, change.path)))
      const docs = $documents.get()
      const current = docs[source.id]
      const stale = () => new Error(t("相关脚本或草稿已变化，请重新预览改名"))
      if (!current || $active.get()[scope.key] !== source.id || current.path !== source.path ||
        current.text !== source.text || current.version !== source.version || current.running || current.saving) throw stale()
      const open = new Map(Object.values(docs).filter(doc => doc.scope.key === scope.key).map(doc => [doc.path, doc]))
      const drafts: CodeDocument[] = []
      const paths = new Set<string>()
      let activeChange: CodeRenameChange | undefined
      for (const [index, change] of changes.entries()) {
        const disk = readFiles[index]!
        const existing = open.get(change.path)
        if (paths.has(change.path) || disk.path !== change.path || disk.version !== change.version ||
          (existing ? existing.text !== change.before || existing.version !== change.version || existing.running || existing.saving
            : disk.text !== change.before)) throw stale()
        paths.add(change.path)
        if (existing?.id === source.id) {
          activeChange = change
        } else {
          drafts.push(existing ? { ...existing, text: change.after, selection: undefined } : {
            id: JSON.stringify([scope.key, 'file', change.path]),
            scope, path: change.path, text: change.after, savedText: disk.text, version: disk.version,
            language: pathLanguage(change.path), saving: false, running: false, outputOpen: false,
          })
        }
      }
      commitActive(activeChange)
      if (drafts.length) $documents.set({ ...$documents.get(), ...Object.fromEntries(drafts.map(doc => [doc.id, doc])) })
    },
    current(scope: string) { const id = $active.get()[scope]; return id ? $documents.get()[id] : undefined },
    adjustEditorZoom(change: 'increase' | 'decrease' | 'reset') {
      const zoom = $editorZoom.get()
      $editorZoom.set(change === 'reset' ? 0 : Math.max(-3, Math.min(10, zoom + (change === 'increase' ? 1 : -1))))
    },
    updateTabLayout(scope: string, update: (current: EditorTabLayout) => EditorTabLayout) {
      const layouts = $tabLayouts.get()
      const current = layouts[scope] ?? EMPTY_EDITOR_TAB_LAYOUT
      const layout = update(current)
      if (layout !== current) $tabLayouts.set({ ...layouts, [scope]: layout })
    },
    activateDocument(scope: string, id: string) {
      if ($documents.get()[id]?.scope.key !== scope) return
      ticket(scope)
      select(scope, id)
    },
    openSource(scope: EditorScope, source: string, text: string, language: string) {
      ticket(scope.key)
      const id = JSON.stringify([scope.key, 'source', source])
      if (!$documents.get()[id]) put({ id, scope, text, version: null, language: codeLanguage(language), saving: false, running: false, outputOpen: false })
      select(scope.key, id)
      return id
    },
    openExecutionSource(scope: EditorScope, cell: Cell & { language: 'python' | 'R' }) {
      const docs = $documents.get()
      const execution = executionFor(scope, cell)
      const original = execution && docs[execution.documentId]
      const snapshot = execution?.snapshot ?? cell.code
      let target = original?.scope.key === scope.key && original.language === cell.language &&
        original.text === snapshot ? original : undefined
      if (!target) {
        const previous = Object.values(docs).find(doc => doc.scope.key === scope.key &&
          doc.executionSnapshot === cell.id && doc.text === snapshot)
        target = previous ?? {
          id: JSON.stringify([scope.key, 'execution', cell.id, crypto.randomUUID()]),
          scope, text: snapshot, version: null, language: cell.language, executionSnapshot: cell.id,
          saving: false, running: false, outputOpen: false,
        }
        if (!previous) put(target)
      }
      const lastRun = {
        snapshot, code: cell.code, cellId: cell.id, language: cell.language, selection: Boolean(execution?.selection),
        ...(execution?.selection ? { selectionFrom: execution.selection.from } : {}),
      }
      const diagnostic = scriptRuntimeIssue({ ...target, running: false, lastRun }, cell)
      ticket(scope.key)
      select(scope.key, target.id)
      $location.set({ documentId: target.id, line: diagnostic?.line ?? execution?.selection?.line ?? 1, column: 0 })
      return target.id
    },
    executionRepairDraft(scope: EditorScope, cell: Cell & { language: 'python' | 'R' }) {
      const run = executionFor(scope, cell)
      const original = run && $documents.get()[run.documentId]
      if (original) {
        if (original.scope.key !== scope.key || original.text !== run.snapshot || original.language !== cell.language ||
            original.running || original.saving || original.lastRun?.cellId !== cell.id) return
        return { draft: original, from: run.selection?.from ?? 0, create: false }
      }
      const draft: CodeDocument = {
        id: JSON.stringify([scope.key, 'execution', cell.id, crypto.randomUUID()]),
        scope, text: run?.snapshot ?? cell.code, version: null, executionSnapshot: cell.id,
        language: cell.language, running: false, saving: false, outputOpen: false,
      }
      return { draft, from: run?.selection?.from ?? 0, create: true }
    },
    // The same absolute path can be open in several conversations on this machine.
    prepareRelocation(connectionId: string | undefined, source: string) {
      const affected = Object.values($documents.get()).filter(doc =>
        doc.scope.owner.connectionId === connectionId && doc.path && relativeFilePath(source, doc.path) !== undefined)
      if (affected.some(doc => doc.running || doc.saving || doc.text !== doc.savedText))
        throw new Error(t("请先保存脚本并等待运行结束，再移动或重命名"))
      return (relocate: (path: string) => string) => {
        if (!affected.length) return
        const docs = { ...$documents.get() }
        for (const original of affected) {
          const doc = docs[original.id]
          if (!doc?.path || doc.path !== original.path) continue
          const path = relocate(doc.path)
          docs[doc.id] = { ...doc, path, language: pathLanguage(path), workspacePath: relativeFilePath(doc.scope.cwd ?? "", path) ?? path }
        }
        $documents.set(docs)
      }
    },
    updateRepairDraft(before: CodeDocument, text: string, create = false) {
      const live = $documents.get()[before.id]
      if (create && !live) {
        put({ ...before, text, selection: undefined })
      } else {
        if (!matchesRepairDraft(before, live)) {
          throw new Error(t('修复期间脚本已变化，请重新检查'))
        }
        patch(before.id, { text, selection: undefined })
      }
      return get(before.id)
    },
    async openFile(scope: EditorScope, path: string, verify?: (text: string) => void, activate = true) {
      const request = activate ? ticket(scope.key) : requests.get(scope.key)
      const initial = new Map(Object.values($documents.get()).filter(d => d.scope.key === scope.key).map(d => [d.id, d]))
      const loaded = await services.read(scope, path)
      const existing = Object.values($documents.get()).find(d => d.scope.key === scope.key && d.path === loaded.path)
      // A relocated document keeps its editor identity, even if the old path is reused.
      const key = JSON.stringify([scope.key, 'file', loaded.path])
      const id = existing?.id ?? ($documents.get()[key] ? crypto.randomUUID() : key)
      if (requests.get(scope.key) !== request) return id
      // Never replace dirty or in-flight drafts when a file is opened again.
      const canReload = !existing || (initial.get(id) === existing && !existing.saving && !existing.running && existing.text === existing.savedText)
      verify?.(!canReload && existing ? existing.text : loaded.text)
      if (canReload) {
        put({ id, scope, path: loaded.path, workspacePath: isAbsoluteFilePath(path) ? existing?.workspacePath : path, text: loaded.text, savedText: loaded.text, version: loaded.version, language: pathLanguage(loaded.path), saving: false, running: false, outputOpen: existing?.outputOpen ?? false, lastRun: existing?.lastRun, lastEditLine: existing?.lastEditLine, reloadRevision: existing ? (existing.reloadRevision ?? 0) + 1 : 0 })
      }
      if (activate && requests.get(scope.key) === request) select(scope.key, id)
      return id
    },
    edit(id: string, text: string, lastEditLine?: number) {
      patch(id, { text, ...(lastEditLine !== undefined ? { lastEditLine } : {}) })
    },
    setDraftPath(id: string, draftPath: string) { patch(id, { draftPath }) },
    readDisk(id: string) {
      const doc = get(id)
      if (!doc.path) throw new Error(t("请先填写脚本保存路径"))
      return services.read(doc.scope, doc.path)
    },
    async adoptDiskVersion(
      draft: CodeDocument,
      disk: { path: string; version: string },
      commit: (before: string, after: string) => void,
    ) {
      const conflict = () => new Error(t("草稿或磁盘版本已变化，请重新对比"))
      const matches = () => {
        const doc = get(draft.id)
        return $active.get()[draft.scope.key] === draft.id && doc.path === draft.path &&
          doc.text === draft.text && doc.version === draft.version && !doc.saving && !doc.running
      }
      if (!draft.path || !matches()) throw conflict()
      const fresh = await services.read(draft.scope, draft.path)
      if (!matches() || fresh.path !== disk.path || fresh.version !== disk.version) throw conflict()
      commit(draft.text, fresh.text)
      if (get(draft.id).text !== fresh.text) throw conflict()
      patch(draft.id, { path: fresh.path, version: fresh.version, savedText: fresh.text, error: undefined })
    },
    async reload(id: string) {
      const before = get(id)
      if (!before.path) throw new Error(t("请先填写脚本保存路径"))
      const loaded = await services.read(before.scope, before.path)
      if (get(id) !== before || get(id).saving || get(id).running) throw new Error(t("读取期间草稿已变化，未替换代码"))
      patch(id, { text: loaded.text, savedText: loaded.text, path: loaded.path, version: loaded.version, selection: undefined, error: undefined, reloadRevision: (get(id).reloadRevision ?? 0) + 1 })
    },
    setSelection(id: string, selection: CodeSelection) { patch(id, { selection }) },
    toggleOutput(id: string) { patch(id, { outputOpen: !get(id).outputOpen }) },
    async save(id: string, newPath?: string, forRun=false) {
      const before = get(id)
      if (before.saving) return
      const path = before.path ?? newPath?.trim()
      if (!path) throw new Error(t("请先填写脚本保存路径"))
      if (!before.path && (isAbsoluteFilePath(path) || /^[a-z][a-z0-9+.-]*:/i.test(path) || path.split(/[\\/]/).some(part => part === '..' || part === '.'))) throw new Error(t("新脚本请使用工作区内相对路径"))
      patch(id, { saving: true, error: undefined })
      try {
        const session = forRun && before.path && before.version && before.scope.owner.connectionId &&
          before.language==='python' && before.scope.sessionId
        const result = session ? await services.save(before.scope,path,before.text,before.version,session)
          : await services.save(before.scope, path, before.text, before.version)
        patch(id, { path: result.path, workspacePath: before.path ? before.workspacePath : path, version: result.version, savedText: before.text, saving: false, language: before.path ? get(id).language : pathLanguage(result.path) })
      } catch (error) { patch(id, { saving: false, error: message(error) }); throw error }
    },
    async run(id: string, selection?: CodeSelection, ...guards: [guard?: KernelVariableContext, expectedCellId?: string]) {
      const before = get(id)
      if (before.running) return
      if (before.scope.kind !== 'native' || !before.scope.sessionId) throw new Error(t("当前会话不支持共享内核运行，可编辑和保存脚本"))
      if (before.language !== 'python' && before.language !== 'R') throw new Error(t("选区运行支持 Python 和 R，其他脚本可编辑保存"))
      if ((selection?.rangeCount ?? 1) > 1) throw new Error(t('请只保留一个光标或选区'))
      const selected = Boolean(selection && selection.to > selection.from)
      const code = selected ? selection!.text : before.text
      if (!code.trim()) throw new Error(t("没有可运行的代码"))
      const lastRun: NonNullable<CodeDocument['lastRun']> = {
        snapshot: before.text, code, selection: selected, language: before.language,
        ...(selected ? { selectionFrom: selection!.from } : {}),
      }
      const at = Date.now()
      const start = performance.now()
      patch(id, { running: true, error: undefined, lastRun, outputOpen: true })
      try {
        // Selections and unsaved drafts cannot supersede a verified full run.
        const evidence = selected || (before.path && before.savedText !== code)
          ? { previewOnly: true as const } : before.path ? {
              inputPaths: [before.path],
              ...(before.scope.owner.connectionId && before.language === 'python' && before.version && !guards[0] && !guards[1]
                ? {scriptVersion: before.version} : {}),
            } : undefined
        const result = evidence
          ? await services.run(before.scope, before.language, code, guards[0], guards[1], evidence)
          : await services.run(before.scope, before.language, code, ...guards)
        patch(id, { running: false, lastRun: { ...lastRun, cellId: result.cellId } })
        const execution: EditorExecution = {
          documentId: id, scopeKey: before.scope.key, cellId: result.cellId, language: before.language, at,
          elapsedMs: Math.round(performance.now() - start), snapshot: before.text, code,
          ...(selected ? { selection: { from: selection!.from, line: selection!.fromLine ?? 1 } } : {}),
        }
        $executions.set([execution, ...$executions.get()].slice(0, 30))
        return result.cellId
      } catch (error) {
        patch(id, { running: false, error: message(error), lastRun: { ...lastRun, error: message(error) } })
        throw error
      }
    },
  }
}
export type CodeEditorStore = ReturnType<typeof createCodeEditorStore>
