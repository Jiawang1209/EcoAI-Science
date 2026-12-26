import { CodeSelectionActions, type SelectionCommands } from "./code-selection-actions.js"
import { useContext as useAnalysisContext } from "react"
import { AnalysisContext, Dependencies, interpretResult, StepOutputs } from "./analysis-steps.js"
import { matchesScript } from "./state/code-editor.js"
import { EditorCodeRename, type PreviewEditorRename } from './editor-code-rename.js'
import { EditorCodeDebug, type DebugEditorScript } from './editor-code-debug.js'
import { EditorCodeAnalysis, type AnalyzeEditorDraft } from './editor-code-analysis.js'
import type { CodeAnalysisPoint } from '../protocol/code-analysis.js'
import { createPortal } from 'react-dom'
import { ConfirmDialog, type ConfirmRequest } from './confirm.js'
import { KernelPlotGallery } from './kernel-plot-gallery.js'
import { ScriptResearchArchiveActions } from './script-research-archive-actions.js'
import type { LoadExecutionEnvironment } from './execution-reproduction-pack.js'
import { ScriptExecutionHistory } from './code-run-comparison.js'
import { EditorExperimentRecords } from './editor-experiment-records.js'
import { EditorDiskVersion } from './editor-disk-version.js'
import { EditorScriptTabs, scriptTabName } from './editor-script-tabs.js'
import { EditorFormatPreview, type PreviewEditorFormat } from './editor-format-preview.js'
import { EditorSelectionRewrite, type SelectionRewritePort } from './editor-selection-rewrite.js'
import { EditorProjectRewrite, type ProjectRewritePort } from './editor-project-rewrite.js'
import { rewriteSourceCurrent, selectionRewriteSource, type SelectionRewriteSource } from './editor-selection-rewrite-model.js'
import { editorInlineCompletion, requestInlineCompletion, type InlineCompletionPort, type InlineCompletionStatus } from './editor-inline-completion.js'
import { displayScriptGuides } from './editor-display-guides.js'
import type { ScriptCommand } from './editor-script-commands.js'
import { EditorProjectScripts, EditorScriptOutline, type FindProjectScripts } from './editor-script-navigation.js'
import { findEditorScriptContent, scriptHitStillMatches, type FindProjectScriptContent } from './editor-script-search.js'
import { scriptOutline } from './script-outline.js'
import { scriptExecutionRange, type ScriptRunMode } from './script-execution-range.js'
import { isKernelPlotOutput } from './kernel-plot-model.js'
import { normalizeFilePath } from './file-navigation.js'
import { canReplayPlot } from "./plot-redraw.js"
import type { ScriptEditRequest } from "./code-editor-ai.js"
import { CodeEditorDiff, DraftChangeReview } from "./code-editor-diff.js"
import { reviewedExecution, scriptEditDiff, type ScriptDiffLine } from './code-editor-ai.js'
import { suggestImports, type ImportSuggestion } from './code-import-suggestions.js'
import { CodeDraftRecoveryPanel, recoveredDraftName, scriptDraftName } from './code-draft-recovery-panel.js'
import { supportsDraftRecovery } from './code-draft-recovery.js'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { useStore } from '@nanostores/react'
import { Compartment, EditorSelection, EditorState, type StateEffect } from '@codemirror/state'
import { Decoration, EditorView, closeHoverTooltips, drawSelection, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from '@codemirror/view'
import { defaultKeymap, history, historyField, historyKeymap, indentWithTab, isolateHistory } from '@codemirror/commands'
import { bracketMatching, foldAll, foldGutter, foldKeymap, unfoldAll, indentOnInput, indentUnit, syntaxHighlighting } from '@codemirror/language'
import { closeBrackets, closeBracketsKeymap, closeCompletion } from '@codemirror/autocomplete'
import { gotoLine, highlightSelectionMatches, openSearchPanel, searchKeymap, selectNextOccurrence } from '@codemirror/search'
import { codeHighlighting, codeLanguage, tidyCodeIndentation, exactWholeDocumentInput } from './code-editor-extensions.js'
import { codeCompletion } from './code-editor-completion.js'
import { editorScriptDiagnostics } from './editor-script-diagnostics.js'
import { editorScriptSignature } from './editor-script-signature.js'
import { editorKernelObjectHover, type EditorKernelLanguage, type EditorKernelObjectPort, type EditorKernelQuery } from './editor-kernel-objects.js'
import { editorKernelCompletion } from './editor-kernel-completion.js'
import { ResearchNoteDialog } from './project-research-notes.js'
import { researchExecutionHints } from './project-research.js'
import { scriptRuntimeIssue, type ScriptRuntimeIssue } from './editor-runtime-diagnostic.js'
import { runtimeNameHints, runtimeNameQuery, type RuntimeNameQuery } from './editor-runtime-name-hints.js'
import { EditorScriptContextMenu } from './editor-script-context-menu.js'
import type {EditorCodeQuote} from './state/selection-quotes.js'
import { REPAIR_RETRIES, runScriptRepair, type RepairProgress } from './editor-script-repair.js'
import { Button, EmptyState } from './primitives.js'
import { 代码文件图标, 关闭图标 } from './icons.js'
import { KernelOutputRow } from './views.js'
import { t, tf, msgid, $lang } from './i18n/index.js'
import type { Cell } from '../protocol/notebook-cells.js'
import type { CodeDocument, CodeEditorStore } from './state/code-editor.js'

// Keep only history data while this window owns the store, never old views or
// keymap callbacks. Explicit reloads and changed text invalidate the snapshot.
const draftHistories = new WeakMap<CodeEditorStore, Map<string, {
  text: string; reloadRevision: number | undefined; history: unknown; scroll: StateEffect<unknown>; selection: EditorSelection
}>>()

const storageExhausted = msgid("磁盘空间或配额不足，未保存。请释放空间后重试，当前草稿仍在编辑器中。")

function ScriptRuntimeNameHints({ language, code, error, load, revision }: {
  language: EditorKernelLanguage
  code: string
  error: ScriptRuntimeIssue['error']
  load: EditorKernelObjectPort['load']
  revision: string
}) {
  const loadRef = useRef(load)
  loadRef.current = load
  const query = useMemo(() => runtimeNameQuery(language, code, error), [language, code, error])
  const [result, setResult] = useState<{ query: RuntimeNameQuery; names: string[] }>()
  useEffect(() => {
    if (!query) return
    let current = true
    const lookup = query.kind === 'field'
      ? { symbol: query.symbol, candidates: 'members' as const }
      : { candidates: 'names' as const }
    void loadRef.current(language, lookup).then(rows => {
      if (current) setResult({ query, names: runtimeNameHints(query, rows) })
    }).catch(() => {})
    return () => { current = false }
  }, [language, query, revision])
  if (!result || result.query !== query || !result.names.length) return null
  return <p className="hint" role="status">
    {query.kind === 'field'
      ? tf('相近字段名 · {0}', result.names.join(', '))
      : tf('相近变量名 · {0}', result.names.join(', '))}
  </p>
}

function CodeInput({ document, store, wordWrap, editorZoom, onSave, onRun, onCommands, onSearchProject, editor, inline, autoInline, reportInline, label, kernelRevision, loadObject, runtimeErrorLine }: {
  document: CodeDocument; store: CodeEditorStore; wordWrap: boolean; editorZoom: number; onSave: () => void; onRun: (mode?: ScriptRunMode) => void; onCommands: () => void; onSearchProject?: (() => void) | undefined; editor: RefObject<EditorView | null>
  label?: string | undefined
  inline?: InlineCompletionPort | undefined
  autoInline: boolean
  reportInline: (status?: InlineCompletionStatus) => void
  kernelRevision?: string | undefined
  loadObject?: EditorKernelQuery['load']
  runtimeErrorLine?: number | undefined
}) {
  const locale = useStore($lang)
  const accessibility = useRef(new Compartment())
  const editorLabels = () => [
    EditorView.contentAttributes.of({role: "textbox", "aria-label": label ?? t("脚本代码编辑器"), "aria-multiline": "true", spellcheck: "false"}),
    EditorState.phrases.of($lang.get() === 'zh' ? {
      Find: '查找', Replace: '替换为', next: '下一个', previous: '上一个', all: '全选',
      'match case': '区分大小写', regexp: '正则', 'by word': '全词',
      replace: '替换', 'replace all': '全部替换', close: '关闭', 'Go to line': '跳转到行', go: '跳转',
    } : {}),
  ]
  const host = useRef<HTMLDivElement>(null)
  const wrapping = useRef(new Compartment())
  const guides = useRef(new Compartment())
  const runtimeMark = useRef(new Compartment())
  const callbacks = useRef({ onSave, onRun, onCommands, onSearchProject }); callbacks.current = { onSave, onRun, onCommands, onSearchProject }
  const inlineConfig = useRef({ inline, autoInline, reportInline })
  inlineConfig.current = { inline, autoInline, reportInline }
  const objectQuery = useRef<EditorKernelQuery>({ revision: kernelRevision, load: loadObject })
  objectQuery.current = { revision: kernelRevision, load: loadObject }
  useLayoutEffect(() => {
    if (!host.current) return
    const language = codeLanguage(document.language)
    const canRun = document.scope.kind === 'native' && !!document.scope.sessionId &&
      (document.language === 'python' || document.language === 'R')
    const retained = draftHistories.get(store)?.get(document.id)
    const restore = retained && retained.reloadRevision === document.reloadRevision ? retained : undefined
    const savedSelection = document.selection
    const text = restore?.text ?? document.text
    const matchesSavedSelection = restore && savedSelection &&
      restore.selection.main.from === savedSelection.from && restore.selection.main.to === savedSelection.to &&
      restore.selection.ranges.length === (savedSelection.rangeCount ?? 1)
    const selection = restore && (text !== document.text || matchesSavedSelection) ? restore.selection
      : savedSelection && EditorSelection.range(savedSelection.from, savedSelection.to)
    const configuration = {
      doc: text,
      ...(selection ? { selection } : {}),
      extensions: [
        wrapping.current.of(wordWrap ? EditorView.lineWrapping : []),
        guides.current.of([]),
        runtimeMark.current.of([]),
        EditorState.lineSeparator.of(document.text.includes('\r\n') ? '\r\n' : '\n'),
        indentUnit.of(document.language === 'R' ? '  ' : '    '),
        EditorState.tabSize.of(document.language === 'R' ? 2 : 4),
        EditorState.allowMultipleSelections.of(true),
        exactWholeDocumentInput,
        editorInlineCompletion(() => {
          const { inline, autoInline, reportInline } = inlineConfig.current
          const { language, scope } = document
          if (!inline || scope.kind !== 'native' || !scope.sessionId ||
            (language !== 'python' && language !== 'R') || store.current(scope.key)?.id !== document.id) return undefined
          return { port: inline, automatic: autoInline, report: reportInline, language, sessionId: scope.sessionId }
        }),
        lineNumbers({
          domEventHandlers: { mousedown(view, block, event) {
            const mouse = event as MouseEvent
            if (mouse.button !== 0 || mouse.ctrlKey || mouse.metaKey || mouse.altKey) return false
            const line = view.state.doc.lineAt(block.from)
            const anchor = mouse.shiftKey ? view.state.selection.main.anchor : line.from
            view.focus()
            view.dispatch({selection: {anchor, head: anchor > line.to ? line.from : line.to}, userEvent: 'select.pointer'})
            return true
          } },
        }), history(), drawSelection(), highlightActiveLine(), highlightActiveLineGutter(),
        bracketMatching(), closeBrackets(), foldGutter(), indentOnInput(), highlightSelectionMatches(),
        syntaxHighlighting(codeHighlighting), language,
        codeCompletion(document.language, editorKernelCompletion(document.language, () => objectQuery.current)),
        editorScriptDiagnostics(document.language), editorScriptSignature(document.language),
        editorKernelObjectHover(document.language, () => objectQuery.current),
        accessibility.current.of(editorLabels()),
        keymap.of([
          { key: 'Mod-d', preventDefault: true, stopPropagation: true, run: view => !view.composing && selectNextOccurrence(view) },
          { key: 'Mod-s', run: () => { if (!view.composing) callbacks.current.onSave(); return true } },
          { key: 'Mod-Enter', run: () => { if (!view.composing) callbacks.current.onRun(); return true } },
          { key: 'Shift-Enter', run: () => {
            if (!canRun) return false
            if (!view.composing) callbacks.current.onRun('statement')
            return true
          } },
          { key: 'Mod-Shift-Enter', run: () => {
            if (!canRun) return false
            if (!view.composing) callbacks.current.onRun('all')
            return true
          } },
          { key: 'Mod-Shift-p', run: () => { if (!view.composing) callbacks.current.onCommands(); return true } },
          { key: 'Mod-p', stopPropagation: true, run: () => {
            if (!callbacks.current.onSearchProject || view.composing) return false
            callbacks.current.onSearchProject()
            return true
          } },
          { key: 'Mod-Shift-f', run: view => document.language === 'python' || document.language === 'R' ? tidyCodeIndentation(view) : false },
          indentWithTab, ...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, ...searchKeymap, ...foldKeymap,
        ]),
        EditorView.updateListener.of(update => {
          if (update.docChanged) {
            let lastEditLine = 1
            update.changes.iterChangedRanges((_from, _to, from) => { lastEditLine = update.state.doc.lineAt(from).number })
            const text = update.state.sliceDoc()
            if (store.$documents.get()[document.id]?.text !== text) store.edit(document.id, text, lastEditLine)
          }
          if (update.docChanged || update.selectionSet) {
            const { doc, selection } = update.state
            const { from, to } = selection.main
            const rangeCount = selection.ranges.length
            store.setSelection(document.id, {
              from, to, text: update.state.sliceDoc(from, to),
              fromLine: doc.lineAt(from).number, toLine: doc.lineAt(Math.max(from, to - 1)).number,
              ...(rangeCount > 1 ? { rangeCount } : {}),
            })
          }
        }),
      ],
    }
    const initial = EditorState.create(configuration)
    const state = restore
      ? EditorState.fromJSON({ ...initial.toJSON(), history: restore.history }, configuration, { history: historyField })
      : initial
    const view = new EditorView({ parent: host.current, state, ...(restore ? { scrollTo: restore.scroll } : {}) })
    editor.current = view
    // A remounted dock can still be laying out when CodeMirror consumes its
    // initial scroll target. Replay the snapshot only for an untouched draft
    // still at the origin. An explicit jump or a new selection takes priority.
    const restoreFrame = restore && text === document.text && !store.$location.get()
      ? requestAnimationFrame(() => {
          if (view.scrollDOM.scrollTop === 0 && view.scrollDOM.scrollLeft === 0 &&
              view.state.doc === state.doc && view.state.selection.eq(state.selection) &&
              !store.$location.get()) view.dispatch({ effects: restore.scroll })
        })
      : undefined
    return () => {
      if (restoreFrame !== undefined) cancelAnimationFrame(restoreFrame)
      const histories = draftHistories.get(store) ?? new Map()
      draftHistories.set(store,histories)
      histories.set(document.id, {
        text: view.state.sliceDoc(), reloadRevision: document.reloadRevision,
        history: view.state.toJSON({ history: historyField }).history, scroll: view.scrollSnapshot(),
        selection: view.state.selection,
      })
      editor.current = null; view.destroy()
    }
    // The view owns its draft while mounted. Wrapping is reconfigured separately below;
    // changing a display preference must not reset undo or selection.
  }, [document.id, document.language, document.reloadRevision, store, editor])
  useLayoutEffect(() => {
    const view = editor.current
    if (!view || store.$documents.get()[document.id]?.text !== document.text) return
    // Keep a cross-file change in this pane's undo history and preserve the unchanged ends.
    if (view.state.sliceDoc() === document.text) return
    const replacement = view.state.toText(document.text)
    const previous = view.state.doc.toString()
    const next = replacement.toString()
    let from = 0, to = previous.length, end = next.length
    while (from < to && from < end && previous[from] === next[from]) from++
    while (to > from && end > from && previous[to - 1] === next[end - 1]) { to--; end-- }
    view.dispatch({
      changes: { from, to, insert: replacement.slice(from, end) },
      annotations: isolateHistory.of('full'),
    })
  }, [document.id, document.text, store, editor])
  useEffect(() => {
    editor.current?.dispatch({ effects: wrapping.current.reconfigure(wordWrap ? EditorView.lineWrapping : []) })
  }, [wordWrap, editor])
  useLayoutEffect(() => {
    const view = editor.current
    if (view) {
      view.dispatch({ effects: closeHoverTooltips })
      closeCompletion(view)
    }
  }, [editor, kernelRevision])
  useEffect(() => {
    editor.current?.dispatch({effects: accessibility.current.reconfigure(editorLabels())})
  }, [locale, editor, label])
  useEffect(() => {
    const language = document.language
    editor.current?.dispatch({ effects: guides.current.reconfigure(
      language === 'python' || language === 'R' ? displayScriptGuides(document.savedText, language) : [],
    ) })
  }, [document.id, document.language, document.reloadRevision, document.savedText, editor])
  useLayoutEffect(() => {
    const view = editor.current
    if (!view) return
    const { state } = view
    const marker = runtimeErrorLine && runtimeErrorLine <= state.doc.lines && state.sliceDoc() === document.text
      ? EditorView.decorations.of(Decoration.set([
        Decoration.line({ class: 'cm-script-runtime-error', attributes: { title: t('上次运行报错') } })
          .range(state.doc.line(runtimeErrorLine).from),
      ]))
      : []
    view.dispatch({ effects: runtimeMark.current.reconfigure(marker) })
  }, [document.id, document.language, document.reloadRevision, document.text, editor, locale, runtimeErrorLine])
  useEffect(() => { editor.current?.requestMeasure() }, [editor, editorZoom])
  return <div className="code-editor-code" ref={host} style={{ '--editor-font-offset': editorZoom + 'px' } as CSSProperties} />
}

type ScriptTool =
  | { id: string; kind: 'commands' | 'outline' | 'project' | 'inline' | 'project-rewrite' | 'research-notes' }
  | { id: string; kind: 'format'; source: CodeDocument }
  | { id: string; kind: 'imports'; source: CodeDocument; change: ImportSuggestion; lines: ScriptDiffLine[] }
  | { id: string; kind: 'selection-rewrite'; source: SelectionRewriteSource; mode: keyof SelectionCommands }

function RemoteRunStatus({phase,since,script}:{phase:"saving"|"starting"|"checking"|"executing"|"recording";since:number;script:boolean}) {
  const [now,setNow] = useState(Date.now)
  useEffect(()=>{
    const timer=setInterval(()=>setNow(Date.now()),500)
    return ()=>clearInterval(timer)
  },[])
  const label = {
    saving:t("保存并核对脚本"),starting:t("启动远端内核"),checking:t("检查项目文件"),
    executing:script ? t("运行独立 Python 脚本") : t("在远端内核中执行"),
    recording:t("保存分析记录"),
  }[phase]
  return <p role="status" className="code-editor-note" data-run-phase={phase}>
    {label} · {Math.floor(Math.max(0,now-since)/1000)} s
  </p>
}

export function CodeEditorPanel({ onRevealRun, onVerify, store, scopeKey, cells, onClose, onAsk, onQuoteCode, onRedrawPlot, onAttachEnvironment, canAttachScript, onInterrupt, scriptContext, loadExecutionEnvironment, analyzeCode, debugCode, previewRename, previewFormat, findProjectScripts, findScriptContent, inlineCompletion, selectionRewrite, projectRewrite, kernelObjects }: {
  store: CodeEditorStore
  scopeKey: string
  cells: readonly Cell[]
  onClose: () => void
  scriptContext?: ReactNode
  analyzeCode?: AnalyzeEditorDraft | undefined
  debugCode?: DebugEditorScript | undefined
  previewRename?: PreviewEditorRename | undefined
  previewFormat?: PreviewEditorFormat | undefined
  inlineCompletion?: InlineCompletionPort | undefined
  selectionRewrite?: SelectionRewritePort | undefined
  projectRewrite?: ProjectRewritePort | undefined
  kernelObjects?: EditorKernelObjectPort | undefined
  findProjectScripts?: FindProjectScripts | undefined
  findScriptContent?: FindProjectScriptContent | undefined
  loadExecutionEnvironment?: LoadExecutionEnvironment | undefined
  onRevealRun?: ((itemId: string) => void) | undefined
  onVerify?: ((path: string) => void) | undefined
  onAsk?: ((text: string) => void) | undefined
  onQuoteCode?: ((quote: EditorCodeQuote) => void) | undefined
  onRedrawPlot?: ((request: ScriptEditRequest, code: string, applied: string) => Promise<void>) | undefined
  onAttachEnvironment?: ((doc: CodeDocument) => Promise<void>) | undefined
  canAttachScript?: (() => boolean) | undefined
  onInterrupt?: ((language: 'python' | 'R') => Promise<unknown>) | undefined
}) {
  useStore($lang)
  const analysis = useAnalysisContext(AnalysisContext)
  const [preparing,setPreparing] = useState<{id:string;since:number}>()
  const docs = useStore(store.$documents), active = useStore(store.$active)
  const layouts = useStore(store.$tabLayouts)
  const wordWrap = useStore(store.$wordWrap)
  const editorZoom = useStore(store.$editorZoom)
  const editPreview = useStore(store.$editPreview)
  const doc = docs[active[scopeKey] ?? '']
  const currentId = useRef(doc?.id); currentId.current = doc?.id
  const currentScope = useRef(scopeKey); currentScope.current = scopeKey
  const currentCells = useRef(cells); currentCells.current = cells
  const repairJob = useRef<{ id: string; scope: string; controller: AbortController; phase: RepairProgress['phase'] } | undefined>(undefined)
  const [repair, setRepair] = useState<{ id: string; scope: string; progress: RepairProgress }>()
  useEffect(() => () => {
    const job = repairJob.current
    if (job && job.id === doc?.id && job.scope === scopeKey) {
      repairJob.current = undefined
      job.controller.abort()
    }
  }, [doc?.id, scopeKey])
  const views = useRef(new Map<string, RefObject<EditorView | null>>())
  const viewFor = (id: string) => {
    let ref = views.current.get(id)
    if (!ref) { ref = { current: null }; views.current.set(id, ref) }
    return ref
  }
  const editor = viewFor(doc?.id ?? '')
  const layout = layouts[scopeKey]
  const pair = layout?.split
  const split = doc && pair?.includes(doc.id) && pair[0] !== pair[1] &&
    pair.every(id => docs[id]?.scope.key === scopeKey && !layout?.hidden.includes(id)) ? pair : undefined
  const compareDisk = useRef<() => void>(null)
  const [tool, setTool] = useState<ScriptTool>()
  const [openRecoveryFor, setOpenRecoveryFor] = useState<string>()
  const [debugFor, setDebugFor] = useState<string>()
  const [analysisFor, setAnalysisFor] = useState<string>()
  const location = useStore(store.$location)
  const [dataWriteback, setDataWriteback] = useState<{ id: string; request: ConfirmRequest }>()
  const [notice, setNotice] = useState<string>()
  const [readingEnvironment, setReadingEnvironment] = useState(false)
  const [localError, setLocalError] = useState<string>()
  const [editApplyError, setEditApplyError] = useState<string>()
  const [automaticInlineFor, setAutomaticInlineFor] = useState<string>()
  const [inlineResult, setInlineResult] = useState<{ id: string; status: InlineCompletionStatus }>()
  useEffect(() => { setEditApplyError(undefined) }, [editPreview?.request.id, editPreview?.code])
  useEffect(() => {
    if (editPreview && (editPreview.request.scopeKey !== scopeKey || editPreview.request.documentId !== doc?.id)) store.closeEditReview()
  }, [scopeKey, doc?.id, editPreview?.request.id, store])
  useEffect(() => {
    setNotice(undefined); setLocalError(undefined)
    setDataWriteback(current => current?.id === doc?.id ? current : undefined)
    setTool(current => current?.id === doc?.id ? current : undefined)
    setInlineResult(current => current?.id === doc?.id ? current : undefined)
  }, [doc?.id])
  useEffect(() => {
    if (!location || location.documentId !== doc?.id) return
    const view = editor.current
    if (!view) return
    store.consumeLocation(location)
    const line = view.state.doc.line(Math.min(location.line, view.state.doc.lines))
    view.dispatch({ selection: EditorSelection.cursor(Math.min(line.to, line.from + location.column)), scrollIntoView: true })
    view.focus()
  }, [location, doc?.id, editor, store])
  const symbols = useMemo(() => {
    if (!doc || tool?.kind !== 'outline' || tool.id !== doc.id || !editor.current ||
      (doc.language !== 'python' && doc.language !== 'R')) return undefined
    return scriptOutline(editor.current.state, doc.language)
  }, [tool, doc?.id, doc?.text, doc?.language, editor])
  if (!doc) return <div className="code-editor-panel"><header className="code-editor-header"><span>{t("代码编辑")}</span><Button variant="ghost" size="icon" aria-label={t("收起代码编辑区")} onClick={onClose}><关闭图标 /></Button></header><EmptyState title={t("从当前对话或脚本预览打开代码")} /></div>
  const focusEditor = () => { if (currentId.current === doc.id) editor.current?.focus() }
  const closeTool = () => { setTool(undefined); focusEditor() }
  const openTool = (kind: Exclude<ScriptTool['kind'], 'format' | 'imports' | 'selection-rewrite'>, id = doc.id) => setTool({ id, kind })
  const currentTool = tool?.id === doc.id ? tool.kind : undefined
  const path = doc.draftPath ?? scriptDraftName('', doc.language)
  const canRecover = supportsDraftRecovery(doc.scope)
  const recoveryOpen = canRecover && openRecoveryFor === doc.id
  const rangeCount = doc.selection?.rangeCount ?? 1
  const multipleRanges = rangeCount > 1
  const step = analysis?.steps.find(item => matchesScript(doc, item.script))
  const selected = !multipleRanges && Boolean(doc.selection && doc.selection.to > doc.selection.from)
  const runSelection = selected || multipleRanges
  const language = doc.language === 'python' || doc.language === 'R' ? doc.language : undefined
  const runReason = doc.scope.kind !== 'native' || !doc.scope.sessionId ? t("当前会话不支持共享内核运行，可编辑和保存脚本") : !language ? t("选区运行支持 Python 和 R，其他脚本可编辑保存") : undefined
  const debugAvailable = debugCode && language === "python" && !runReason && !doc.scope.owner.connectionId
  const inline = !runReason ? inlineCompletion : undefined
  const rewrite = !runReason ? selectionRewrite : undefined
  const repairProgress = repairJob.current?.id === doc.id && repair?.id === doc.id && repair.scope === scopeKey ? repair.progress : undefined
  const project = doc.scope.kind === 'native' && doc.scope.sessionId ? projectRewrite : undefined
  const canRewrite = rewrite && selected && !doc.running && !doc.saving
  const startSelection = (mode: keyof SelectionCommands) => {
    const view = editor.current
    if (!view || view.composing || !canRewrite) return
    try {
      setTool({ id: doc.id, kind: 'selection-rewrite', mode, source: selectionRewriteSource(view.state, doc) })
      setLocalError(undefined)
      setNotice(undefined)
    } catch (error) { setLocalError(error instanceof Error ? error.message : String(error)) }
  }
  const openRewrite = () => startSelection('rewrite')
  const selectionCommands: SelectionCommands | undefined = canRewrite ? {
    rewrite: openRewrite,
    explain: () => startSelection('explain'),
    optimize: () => startSelection('optimize'),
  } : undefined

  const inlineStatus = inlineResult?.id === doc.id ? inlineResult.status : undefined
  const jumpToAnalysis = async (point: CodeAnalysisPoint) => {
    const id = point.path ? await store.openFile(doc.scope, point.path) : doc.id
    if (currentScope.current === scopeKey && store.current(scopeKey)?.id === id) {
      store.requestLocation(id, point.line, point.column)
    }
  }
  const editorCursor = () => {
    const view = editor.current
    if (!view) return { line: 1, column: 0 }
    const anchor = view.state.selection.main.head
    const line = view.state.doc.lineAt(anchor)
    return { line: line.number, column: anchor - line.from }
  }
  const completeAnalysis = (label: string, position: { line: number; column: number }) => {
    const view = editor.current
    if (!view || view.composing || view.state.readOnly || view.state.sliceDoc() !== doc.text) return false
    const { from, to } = view.state.selection.main
    const line = view.state.doc.lineAt(from)
    if (view.state.selection.ranges.length !== 1 || from !== to ||
      line.number !== position.line || from - line.from !== position.column) return false
    const prefixPattern = language === 'R' ? /[.\p{ID_Continue}]+$/u : /\p{ID_Continue}+$/u
    const prefix = view.state.sliceDoc(line.from, from).match(prefixPattern)?.[0] ?? ''
    const start = from - prefix.length
    view.dispatch({
      changes: { from: start, to, insert: label },
      selection: EditorSelection.cursor(start + label.length),
      userEvent: 'input.complete',
    })
    view.focus()
    return true
  }
  const savingRun = preparing?.id===doc.id ? preparing : undefined
  const inFlight = doc.running && doc.scope.owner.connectionId
    ? cells.findLast(c=>c.who==='you' && c.status==='running' && c.language===doc.lastRun?.language && c.code===doc.lastRun?.code)
    : undefined
  const progress = inFlight?.progress
  const cell = doc.running ? inFlight : doc.lastRun?.cellId ? cells.find(c => c.id === doc.lastRun!.cellId) : undefined
  const runtimeIssue = scriptRuntimeIssue(doc, cell)
  const recentRun = language && kernelObjects?.recentRuns[language]
  const runtimeRevision = language && kernelObjects && recentRun && recentRun.cellId === cell?.id &&
    cell.outputs.some(item => item.output === runtimeIssue?.error && item.kernelInstanceId === recentRun.instanceId)
    ? kernelObjects.revisions[language] : undefined
  const write = async (draft: CodeDocument) => {
    setLocalError(undefined); setNotice(undefined)
    try {
      await store.save(draft.id, draft.draftPath ?? scriptDraftName('', draft.language))
      if (currentScope.current === scopeKey && currentId.current === draft.id) setNotice(t("已保存脚本"))
    } catch (error) {
      if (currentScope.current === scopeKey && currentId.current === draft.id) setLocalError(error instanceof Error ? error.message : String(error))
    }
  }
  const save = async (id = doc.id) => {
    const doc = store.current(scopeKey)
    if (doc?.id !== id || doc.saving || dataWriteback?.id === doc.id) return
    const target = doc.path
    if (!target || doc.savedText === doc.text ||
        !/\.(?:csv|tsv|xlsx?|ods|parquet|feather|rds|rdata|dta|sav|gpkg|shp|tiff?|nc|h5|hdf5|sqlite3?)(?:\.gz)?$/i.test(target)) {
      await write(doc)
      return
    }
    const stillCurrent = () => {
      const active = store.current(scopeKey)
      if (currentId.current === doc.id && active?.id === doc.id && active.path === target &&
          active.version === doc.version && active.text === doc.text && !active.saving) return true
      setLocalError(t("数据草稿已变化，请重新确认保存"))
      return false
    }
    setDataWriteback({ id: doc.id, request: {
      title: t("覆盖原始数据文件？"),
      detail: target,
      safety: t("请选择写回原文件，或将当前内容存为独立副本。"),
      confirmLabel: t("写回原数据文件"),
      onConfirm: () => { if (stillCurrent()) void write(doc) },
      altLabel: t("转为副本草稿"),
      onAlt: () => {
        if (!stillCurrent()) return
        const copy = store.openSource(doc.scope, crypto.randomUUID(), doc.text, doc.language)
        store.setDraftPath(copy, 'copy-' + normalizeFilePath(target).split('/').at(-1))
      },
    } })
  }
  const run = async (id = doc.id, mode?: ScriptRunMode) => {
    const draft = store.current(scopeKey)
    if (draft?.id !== id || draft.running || preparing?.id === id || (repairJob.current?.id === id && repairJob.current.scope === scopeKey)) return
    setLocalError(undefined); setNotice(undefined)
    try {
      const view = views.current.get(id)?.current
      const state = view?.state
      let selection = draft.selection
      let next: number | undefined
      if (mode === 'all') selection = undefined
      else if (mode) {
        if (!state || view?.composing || state.sliceDoc() !== draft.text) throw new Error(t('编辑器内容已变化，请重新选择运行范围'))
        if (draft.language !== 'python' && draft.language !== 'R') return
        const execution = scriptExecutionRange(state, draft.language, mode)
        selection = execution.range
        next = execution.next
      }
      const whole = !selection || selection.from === selection.to
      const source = analysis?.steps.find(item => matchesScript(draft, item.script))
      if (analysis && whole && draft.path && (source || (draft.savedText === draft.text && /(?:^|\/)analysis\/scripts\/[^/]+\.(py|r)$/i.test(draft.path)))) {
        if (!analysis.active() || draft.saving) throw Error(t("请在当前对话空闲时操作"))
        if (draft.scope.owner.connectionId) setPreparing({id,since:Date.now()})
        let disk
        try {
          if (draft.text !== draft.savedText) await store.save(id, undefined, true)
          disk = await store.readDisk(id)
        } finally {
          if (draft.scope.owner.connectionId) setPreparing(current => current?.id === id ? undefined : current)
        }
        const current = store.current(scopeKey)
        if (!analysis.active() || current?.id !== id || current.text !== draft.text ||
            current.savedText !== current.text || current.version !== disk.version || current.running || current.saving)
          throw Error(t("文件内容或状态已变，请重新生成建议"))
        await store.run(id)
        const updated = (await analysis.refresh()).find(item => matchesScript(current, item.script))
        if (updated && updated.execution !== source?.execution) void interpretResult(analysis, updated)
      } else await store.run(id, selection)
      if (next !== undefined && view && state && currentScope.current === scopeKey && store.current(scopeKey)?.id === id &&
          views.current.get(id)?.current === view && view.state.doc === state.doc && view.state.selection.eq(state.selection)) {
        view.dispatch({ selection: EditorSelection.cursor(next), scrollIntoView: true })
      }
    } catch (error) {
      if (currentScope.current === scopeKey && currentId.current === id) setLocalError(error instanceof Error ? error.message : String(error))
    }
  }
  const startRepair = () => {
    const view = editor.current
    if (!rewrite || !view || doc.running || doc.saving || doc.scope.owner.connectionId || repairJob.current) return
    const job = { id: doc.id, scope: scopeKey, controller: new AbortController(), phase: 'running' as RepairProgress['phase'] }
    repairJob.current = job
    setLocalError(undefined)
    setNotice(undefined)
    void runScriptRepair({
      draft: doc, view, store, port: rewrite, signal: job.controller.signal, cells: () => currentCells.current,
      current: () => currentScope.current === scopeKey && currentId.current === doc.id && editor.current === view
        ? store.current(scopeKey) : undefined,
      progress: progress => {
        job.phase = progress.phase
        if (repairJob.current === job) setRepair({ id: job.id, scope: job.scope, progress })
      },
    }).then(attempt => {
      if (repairJob.current === job && attempt !== undefined) {
        setNotice(attempt ? tf('自动调试完成，已重试 {0} 次', attempt) : t('代码运行成功'))
      }
    }).catch(error => {
      if (repairJob.current === job && !job.controller.signal.aborted) {
        setLocalError(error instanceof Error ? error.message : String(error))
      }
    }).finally(() => {
      if (repairJob.current !== job) return
      repairJob.current = undefined
      setRepair(undefined)
    })
  }
  const stopRepair = () => {
    const job = repairJob.current
    if (!job || job.id !== doc.id || job.scope !== scopeKey) return
    repairJob.current = undefined
    job.controller.abort()
    setRepair(undefined)
    setNotice(t('已结束自动调试'))
    if (job.phase === 'running' && store.current(scopeKey)?.running && language) {
      void onInterrupt?.(language).catch(error => {
        if (currentScope.current === scopeKey && currentId.current === doc.id) setLocalError(String(error))
      })
    }
  }
  const ask = (insert = false) => {
    if (!onAsk || currentScope.current !== scopeKey || store.current(scopeKey)?.id !== doc.id) return
    try {
      const view = editor.current
      if (!view || view.composing || view.state.readOnly || view.state.sliceDoc() !== doc.text) return
      if (canAttachScript && !canAttachScript()) throw new Error(t('输入框已有脚本请求，请先发送或清空'))
      if (view.state.selection.ranges.length !== 1) throw new Error(t('请只保留一个光标或选区'))
      if (insert && !view.state.selection.main.empty) throw new Error(t('请先取消选区，再生成新代码'))
      const request = store.prepareEdit(doc.id, path, insert ? view.state.selection.main.head : undefined)
      if (doc.scope.kind === 'native' && doc.scope.sessionId) store.linkScript(doc.id, doc.path ?? path)
      onAsk(request.prompt)
      setLocalError(undefined)
      setNotice(insert ? tf('已带入完整草稿，填写要在 L{0} 插入的代码要求后发送', request.selection.fromLine ?? 1) :
        t("完整草稿与选区已带入当前对话，填写修改要求后发送"))
    } catch (error) { setLocalError(error instanceof Error ? error.message : String(error)) }
  }
  const quoteCode = () => {
    if (!onQuoteCode || currentScope.current !== scopeKey || store.current(scopeKey)?.id !== doc.id) return
    const view = editor.current
    const sessionId = doc.scope.sessionId
    if (!view || !sessionId || view.composing || view.state.readOnly || view.state.sliceDoc() !== doc.text ||
        view.state.selection.ranges.length !== 1 || view.state.selection.main.empty) return
    const {from, to} = view.state.selection.main
    const first = view.state.doc.lineAt(from)
    const last = view.state.doc.lineAt(to - 1)
    const file = (doc.path ?? path).split('/').at(-1)?.replace(/[\r\n]/g, ' ').slice(0, 155) || t("未保存脚本")
    try {
      onQuoteCode({
        id: crypto.randomUUID(), text: view.state.sliceDoc(from, to),
        source: {
          kind: 'script', sessionId, documentId: doc.id, from, to, line: first.number, column: from - first.from,
          label: `${file} · L${first.number}${last.number === first.number ? '' : '–' + last.number}`,
        },
      })
      setLocalError(undefined)
      setNotice(undefined)
    } catch (error) {
      setLocalError(error instanceof Error ? error.message : String(error))
    }
  }
  const attachEnvironment = async () => {
    if (!onAttachEnvironment || readingEnvironment) return
    setReadingEnvironment(true)
    setLocalError(undefined)
    try { await onAttachEnvironment(doc) }
    catch (error) {
      if (currentId.current === doc.id) setLocalError(error instanceof Error ? error.message : String(error))
    } finally { setReadingEnvironment(false) }
  }
  const askAboutSelection = onQuoteCode ? quoteCode : onAsk ? () => ask() : undefined
  const applyAI = (mode: 'document' | 'selection', redraw = false, omitted?: number[], execute = false) => {
    if (!editPreview) return
    const { request, code } = editPreview
    try {
      store.applyEdit(request.id, scopeKey, code, mode, (before, after) => {
        const view = editor.current
        if (!view || view.composing || view.state.sliceDoc() !== before) throw new Error(t("编辑器内容已变化，请重新带入对话"))
        let index = 0
        while (index < before.length && before[index] === after[index]) index++
        // CodeMirror counts a CRLF line break as one position.
        const anchor = after.slice(0, index).replace(/\r\n/g, '\n').length
        view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: after }, selection: { anchor },
          effects: EditorView.scrollIntoView(anchor, { y: 'center' }), annotations: isolateHistory.of('full'), userEvent: 'input.aiEdit' })
        view.focus()
      }, omitted)
      setLocalError(undefined)
      setEditApplyError(undefined)
      setNotice(t("AI 修改已应用到原脚本草稿，可撤销；保存和运行仍由你操作"))
      const applied = store.$documents.get()[request.documentId]?.text
      if (execute && !redraw && !omitted?.length && !runReason && applied !== undefined &&
          currentScope.current === scopeKey && store.current(scopeKey)?.id === request.documentId) {
        const target = reviewedExecution(request, applied, mode)
        if (target) {
          // Run the reviewed in-memory source only. The normal analysis-step
          // command can save a linked script before running it.
          setNotice(undefined)
          void store.run(request.documentId, target === 'all' ? undefined : target).catch(error => {
            if (currentId.current === request.documentId) setLocalError(error instanceof Error ? error.message : String(error))
          })
        }
      } else if (redraw && !omitted?.length && onRedrawPlot && applied !== undefined) {
        setNotice(t("已应用修改，正在重绘原图"))
        void onRedrawPlot(request, code, applied).then(() => {
          if (currentId.current === request.documentId) setNotice(t("已通过原内核重绘，可在图形历史中查看"))
        }, error => {
          if (currentId.current !== request.documentId) return
          setNotice(undefined)
          setLocalError(error instanceof Error ? error.message : String(error))
        })
      }
      queueMicrotask(() => editor.current?.focus())
    } catch (error) { setEditApplyError(error instanceof Error ? error.message : String(error)) }
  }
  const jumpLine = (line: number) => {
    setTool(undefined)
    store.requestLocation(doc.id, line)
  }
  const jumpToRuntimeError = () => {
    const draft = store.current(scopeKey)
    const view = editor.current
    if (!draft || draft.id !== doc.id || currentScope.current !== scopeKey || !view ||
        view.state.sliceDoc() !== draft.text) return
    const line = scriptRuntimeIssue(draft, cell)?.line
    if (line !== undefined) jumpLine(line)
  }
  const commands: ScriptCommand[] = [
    { id: 'zoom-in', label: t('放大编辑字体'), run: () => store.adjustEditorZoom('increase') },
    { id: 'zoom-out', label: t('缩小编辑字体'), run: () => store.adjustEditorZoom('decrease') },
    { id: 'zoom-reset', label: t('还原编辑字号'), run: () => store.adjustEditorZoom('reset') },
    { id: 'go-to-line', label: t('跳转到行'), run: () => { if (editor.current) gotoLine(editor.current) } },
    { id: 'find', label: t('查找替换'), run: () => { if (editor.current) openSearchPanel(editor.current) } },
    { id: 'select-next-occurrence', label: t('选中下一处相同文本'), run: () => {
      if (editor.current && !editor.current.composing) selectNextOccurrence(editor.current)
    } },
    { id: 'fold', label: t('折起全部代码块'), run: () => { if (editor.current) foldAll(editor.current) } },
    { id: 'unfold', label: t('展开全部代码块'), run: () => { if (editor.current) unfoldAll(editor.current) } },
    { id: 'last-edit', label: t('上次编辑行'), run: () => jumpLine(doc.lastEditLine ?? 1) },
    { id: 'output', label: t('运行结果'), run: () => store.toggleOutput(doc.id) },
  ]
  if (!runReason && !doc.running) commands.push(
    { id: 'execute-statement', label: t('执行当前表达式'), run: () => void run(doc.id, 'statement') },
    { id: 'execute-line', label: t('执行当前行'), run: () => void run(doc.id, 'line') },
    { id: 'execute-definition', label: t('执行函数定义'), run: () => void run(doc.id, 'function') },
    { id: 'execute-section', label: t('执行当前段'), run: () => void run(doc.id, 'section') },
    { id: 'execute-script', label: t('执行整个脚本'), run: () => void run(doc.id, 'all') },
  )
  if (rewrite && !doc.scope.owner.connectionId && !doc.running && !doc.saving && !repairProgress) {
    commands.push({ id: 'run-with-repair', label: t('运行并自动修复'), run: startRepair })
  }
  if (language) commands.unshift({ id: 'outline', label: t('代码大纲'), run: () => openTool('outline') })
  if (language && !doc.running && !doc.saving) commands.push({ id: 'imports', label: t('导入建议'), run: () => {
    const view = editor.current
    if (!view || view.composing || view.state.readOnly || view.state.sliceDoc() !== doc.text) return
    setNotice(undefined)
    setLocalError(undefined)
    try {
      const change = suggestImports(view.state, language)
      if (!change) { setNotice(t('没有可建议的常用导入')); return }
      const after = view.state.update({ changes: change }).state.sliceDoc()
      setTool({ id: doc.id, kind: 'imports', source: doc, change, lines: scriptEditDiff(doc.text, after) })
    } catch (error) { setLocalError(error instanceof Error ? error.message : String(error)) }
  } })
  commands.unshift({ id: 'project', label: t('项目速查'), run: () => openTool('project') })
  if (previewFormat && !runReason && !doc.scope.owner.connectionId && doc.text.trim() && !doc.saving && !doc.running) {
    commands.push({ id: 'format', label: t('本机格式化预览'), run: () => setTool({ id: doc.id, kind: 'format', source: doc }) })
  }
  if (inline) commands.push({ id: 'inline', label: t('AI 行内补全'), run: () => openTool('inline') })
  const researchSession = doc.scope.kind === 'native' && onAsk ? doc.scope.sessionId : undefined
  if (researchSession) commands.push({ id: 'research-notes', label: t('分析进度'), run: () => openTool('research-notes') })
  const canGenerate = onAsk && doc.scope.kind === 'native' && doc.scope.sessionId && !doc.running && !doc.saving
  if (canGenerate) commands.push({ id: 'insert-at-cursor', label: t('在此生成代码'), run: () => ask(true) })
  if (canRewrite) commands.push({ id: 'selection-rewrite', label: t('AI 选区改写'), run: openRewrite })
  if (project) commands.push({ id: 'project-rewrite', label: t('AI 多脚本改写'), run: () => openTool('project-rewrite') })
  if (canRecover) commands.push({ id: 'recovery', label: t('草稿版本'), run: () => setOpenRecoveryFor(doc.id) })
  if (doc.path && !doc.saving && !doc.running) commands.push({ id: 'disk', label: t('对比磁盘版本'), run: () => compareDisk.current?.() })
  const problem = localError ?? doc.error
  const visibleProblem = problem === storageExhausted ? t(storageExhausted) : problem
  const scopeDocuments = split ? Object.values(docs).filter(item => item.scope.key === scopeKey) : []
  return <section className="code-editor-panel" aria-label={t("代码编辑区")}>
    <header className="code-editor-header">
      <span className="code-editor-name">{doc.path ? <代码文件图标 /> : null}<span title={doc.path}>{doc.path?.split('/').pop() ?? (doc.executionSnapshot ? t("执行快照") : t("未保存脚本"))}</span>{doc.text !== doc.savedText ? <span className="code-editor-dirty" aria-label={t("未保存修改")}> •</span> : null}</span>
      <div className="code-editor-actions">
        <Button size="sm" variant="ghost" className="code-editor-wrap" aria-pressed={wordWrap} onClick={() => store.$wordWrap.set(!wordWrap)}>{t("自动换行")}</Button>
        <Button size="sm" variant="ghost" disabled={!language} aria-description={t("按语法整理选中行或整个脚本的缩进（Mod+Shift+F）")} onClick={() => { if (editor.current) tidyCodeIndentation(editor.current) }}>{t("整理缩进")}</Button>
        <Button size="sm" variant="ghost" aria-label={t("保存脚本")} disabled={doc.saving} onClick={() => void save()}>{doc.saving ? t("保存中…") : t("保存")}</Button>
        <Button size="sm" variant="primary" className="code-editor-run" data-selection-label={t("运行选区")} aria-label={runSelection ? t("运行选区") : t("运行脚本")} disabled={!!savingRun || doc.running || !!repairProgress || !!runReason || !doc.text.trim()} onClick={() => void run()}><span>{doc.running ? t("运行中…") : runSelection ? t("运行选区") : t("运行")}</span></Button>
        <Button size="icon" variant="ghost" aria-label={t("收起代码编辑区")} onClick={onClose}><关闭图标 /></Button>
      </div>
    </header>
    <EditorScriptTabs key={scopeKey} doc={doc} store={store} split={split} commands={commands} commandsOpen={currentTool === 'commands'}
      openCommands={() => openTool('commands')} closeCommands={closeTool} />
    {currentTool === 'research-notes' && researchSession ? <ResearchNoteDialog key={researchSession}
      sessionId={researchSession} onClose={closeTool} returnFocus={focusEditor}
      hints={() => {
        const labels = new Map<string, string>()
        for (const execution of store.$executions.get()) {
          const script = store.$documents.get()[execution.documentId]
          if (script?.scope.sessionId !== researchSession) continue
          const path = script?.path ?? script?.draftPath
          if (path) labels.set(execution.cellId, path)
        }
        return researchExecutionHints(cells, labels)
      }}
      insert={text => {
        if (!onAsk || currentScope.current !== scopeKey || (canAttachScript && !canAttachScript())) return false
        onAsk(text)
        return true
      }} /> : null}
    {currentTool === 'outline' ? symbols ? <EditorScriptOutline symbols={symbols} close={closeTool} jump={jumpLine} /> :
      <div className="code-editor-note">
        <p role="status">{t('当前脚本过长或仍在解析，暂时无法生成大纲')}</p>
        <Button size="sm" variant="ghost" onClick={closeTool}>{t('取消')}</Button>
      </div> : null}
    {currentTool === 'project' ? <EditorProjectScripts find={findProjectScripts} close={closeTool}
      findContent={query => findEditorScriptContent(Object.values(store.$documents.get()).filter(item => item.scope.key === scopeKey),
        query, findScriptContent)}
      open={async (hit, query) => {
        const verify = query ? (text: string) => {
          if (!scriptHitStillMatches(text, hit, query)) throw new Error(t('脚本正文已变化，请重新搜索'))
        } : undefined
        let id: string
        if (hit.documentId) {
          const item = store.$documents.get()[hit.documentId]
          if (!item || item.scope.key !== scopeKey) throw new Error(t('脚本正文已变化，请重新搜索'))
          verify?.(item.text)
          id = item.id
          store.activateDocument(scopeKey, id)
        } else id = await store.openFile(doc.scope, hit.path, verify)
        if (currentScope.current === scopeKey && store.current(scopeKey)?.id === id) {
          setTool(undefined)
          store.requestLocation(id, hit.line, hit.column)
        }
      }} /> : null}
    {inline && currentTool === 'inline' ? <section className="code-editor-note" aria-label={t('AI 行内补全')}>
      <p>{t('当前模型将收到光标附近的代码。按 Alt+/ 请求，Tab 接受，Esc 取消。')}</p>
      <label className="code-script-search-content">
        <input type="checkbox" checked={automaticInlineFor === doc.id}
          onChange={event => setAutomaticInlineFor(event.target.checked ? doc.id : undefined)} />
        {t('输入停顿后自动预测')}
      </label>
      <Button size="sm" variant="secondary" onClick={() => { if (editor.current) requestInlineCompletion(editor.current) }}>{t('预测一次')}</Button>
      <Button size="sm" variant="ghost" onClick={closeTool}>{t('收起补全设置')}</Button>
    </section> : null}
    {inline && inlineStatus?.kind === 'waiting' ? <p role="status" className="code-editor-note">{t('正在生成行内建议…')}</p> : null}
    {inline && inlineStatus?.kind === 'error' ? <p role="status" className="code-editor-note">{inlineStatus.text}</p> : null}
    {inline && inlineStatus?.kind === 'suggestion' ? <p role="status" className="sr-only">
      {tf('行内建议：{0}。按 Tab 接受，按 Esc 取消。', inlineStatus.text)}
    </p> : null}
    {project && currentTool === 'project-rewrite' ? <EditorProjectRewrite draft={doc} port={project}
      documents={Object.values(docs).filter(item => item.scope.key === scopeKey && !layout?.hidden.includes(item.id))}
      adopt={(sources, changes) => {
        if (currentScope.current !== scopeKey || store.current(scopeKey)?.id !== doc.id) {
          throw new Error(t('项目草稿已变化，请重新生成多脚本改写'))
        }
        store.applyProjectRewrite(scopeKey, sources, changes)
        setNotice(tf('已将改写应用到 {0} 份草稿', changes.length))
      }}
      close={() => {
        setTool(undefined)
        requestAnimationFrame(() => { if (currentScope.current === scopeKey) focusEditor() })
      }} /> : null}
    {rewrite && tool?.kind === 'selection-rewrite' && tool.id === doc.id ?
      <EditorSelectionRewrite key={tool.mode} mode={tool.mode} source={tool.source} draft={doc} editor={editor} port={rewrite}
        close={() => {
          setTool(undefined)
          requestAnimationFrame(() => { if (currentScope.current === scopeKey) focusEditor() })
        }}
        adopt={(candidate, runSelection) => {
          const view = editor.current
          const latest = store.current(scopeKey)
          const { source } = tool
          if (!view || !latest || view.composing || currentScope.current !== scopeKey ||
              !rewriteSourceCurrent(source, view.state, latest)) throw new Error(t('选区或草稿已变化，请重新请求改写'))
          const text = view.state.toText(candidate.replacement)
          const change = view.state.update({
            changes: { from: source.from, to: source.to, insert: text },
            selection: EditorSelection.cursor(source.from + text.length),
            annotations: isolateHistory.of('full'), userEvent: 'input.aiEdit',
          })
          view.dispatch(change)
          if (store.current(scopeKey)?.text !== change.state.sliceDoc()) throw new Error(t('编辑器未应用这次选区改写'))
          if (runSelection) {
            const from = source.from, to = from + text.length
            void store.run(doc.id, { from, to, text: candidate.replacement,
              fromLine: view.state.doc.lineAt(from).number, toLine: view.state.doc.lineAt(Math.max(from, to - 1)).number,
            }).catch(error => {
              if (currentScope.current === scopeKey && currentId.current === doc.id) {
                setLocalError(error instanceof Error ? error.message : String(error))
              }
            })
          } else setNotice(t('选区改写已应用到草稿，可撤销'))
        }} /> : null}
    {tool?.kind === 'imports' && tool.id === doc.id ?
      <DraftChangeReview title={t('导入建议')} lines={tool.lines} confirmLabel={t('将导入添加到草稿')} close={closeTool}
        adopt={() => {
          const view = editor.current
          const latest = store.current(scopeKey)
          const { source, change } = tool
          if (!view || view.composing || view.state.readOnly || currentScope.current !== scopeKey ||
              latest?.id !== source.id || latest.saving || latest.running || latest.path !== source.path ||
              latest.draftPath !== source.draftPath || latest.version !== source.version ||
              latest.reloadRevision !== source.reloadRevision || latest.text !== source.text ||
              view.state.sliceDoc() !== source.text) throw new Error(t('草稿已变化，请重新生成导入建议'))
          view.dispatch({ changes: change, annotations: isolateHistory.of('full'), userEvent: 'input.imports' })
        }} /> : null}
    {previewFormat && tool?.kind === 'format' && tool.id === doc.id ?
      <EditorFormatPreview source={tool.source} current={doc} preview={previewFormat} close={closeTool}
        apply={(before, after) => {
          const view = editor.current
          const latest = store.current(scopeKey)
          if (!view || view.composing || currentScope.current !== scopeKey || latest?.id !== before.id ||
            latest.version !== before.version || latest.path !== before.path || latest.scope.key !== before.scope.key ||
            latest.saving || latest.running || latest.text !== before.text || view.state.sliceDoc() !== before.text) {
            throw new Error(t('草稿已变化，请重新生成格式化预览'))
          }
          view.dispatch({
            changes: { from: 0, to: view.state.doc.length, insert: after },
            annotations: isolateHistory.of('full'), userEvent: 'input.format',
          })
        }} /> : null}
    <div className="code-editor-location"><span>{doc.scope.label}</span><span title={doc.path}>{doc.path ?? t("来自当前对话")}</span><span>{doc.language === 'python' ? t("Python · 4 空格") : doc.language === 'R' ? t("R · 2 空格") : doc.language}</span></div>
    {scriptContext}
    {!doc.path ? <label className="code-editor-save-path">
      {t("脚本保存路径")}
      <input className="control" aria-label={t("脚本保存路径")} value={path} onChange={e => store.setDraftPath(doc.id, e.target.value)} placeholder="analysis.py" />
    </label> : null}
    {runReason ? <p className="code-editor-note">{runReason}</p> : null}
    {visibleProblem ? <div className="code-editor-note"><p className="field-error" role="alert">{visibleProblem}</p>{doc.path ? <Button size="sm" variant="ghost" onClick={() => void store.reload(doc.id).then(() => { if (currentId.current === doc.id) { setLocalError(undefined); setNotice(undefined) } }).catch(error => { if (currentId.current === doc.id) setLocalError(String(error)) })}>{t("放弃草稿并重读")}</Button> : null}</div> : null}
    {repairProgress ? <div className="code-editor-repair">
      <span role="status">{tf('自动调试 · 已重试 {0}/{1}', repairProgress.attempt, REPAIR_RETRIES)}
        {repairProgress.phase === 'repairing' ? ' · ' + t('正在生成修复建议') : ''}</span>
      <Button size="sm" variant="ghost" onClick={stopRepair}>{t('结束自动调试')}</Button>
    </div> : null}
    {doc.path ? <EditorDiskVersion key={'disk:' + doc.id} doc={doc} compareRef={compareDisk} read={() => store.readDisk(doc.id)} focusEditor={() => { if (currentId.current === doc.id) editor.current?.focus() }}
      adopt={({ draft, disk }) => store.adoptDiskVersion(draft, disk, (before, after) => {
        const view = editor.current
        if (!view || view.composing || currentId.current !== draft.id || currentScope.current !== scopeKey || view.state.sliceDoc() !== before) {
          throw new Error(t("草稿或磁盘版本已变化，请重新对比"))
        }
        if (before !== after) view.dispatch({
          changes: { from: 0, to: view.state.doc.length, insert: after },
          annotations: isolateHistory.of('full'), userEvent: 'input.diskVersion',
        })
        setLocalError(undefined)
      })} /> : null}
    <div className="code-editor-panes" data-split={split ? true : undefined}>
      {(split ?? [doc.id]).map((id, index) => {
        const draft = docs[id]!
        const paneView = viewFor(id)
        const activePane = id === doc.id
        const kernelLanguage = draft.language === 'R' || draft.language === 'python' ? draft.language : undefined
        const kernelPort = draft.scope.kind === 'native' && !draft.scope.owner.connectionId && !draft.running ? kernelObjects : undefined
        const activate = () => { if (store.current(scopeKey)?.id !== id) store.activateDocument(scopeKey, id) }
        return <div className="code-editor-pane" key={id} data-active={activePane} onFocusCapture={activate}>
          {activePane && paneView.current && selected && !tool && (selectionCommands || askAboutSelection) ?
            <CodeSelectionActions view={paneView.current} editing={false} dismiss={() => {}}>
              {selectionCommands ? <>
                <Button variant="ghost" size="sm" onClick={selectionCommands.rewrite}>{t("改写选区")}</Button>
                <Button variant="ghost" size="sm" onClick={selectionCommands.explain}>{t("解释代码")}</Button>
                <Button variant="ghost" size="sm" onClick={selectionCommands.optimize}>{t("优化选区")}</Button>
              </> : null}
              {askAboutSelection ? <Button variant="ghost" size="sm" onClick={askAboutSelection}>{t("添加到对话")}</Button> : null}
            </CodeSelectionActions> : null}
          <EditorScriptContextMenu commands={activePane ? selectionCommands : undefined} editor={paneView} report={setLocalError}
            ask={activePane && !draft.running && !draft.saving ? askAboutSelection : undefined}
            generate={activePane && canGenerate ? () => ask(true) : undefined}>
            <CodeInput document={draft} store={store} wordWrap={wordWrap} editorZoom={editorZoom} editor={paneView}
              label={split ? (index ? t('右栏') : t('左栏')) + ' · ' +
                scriptTabName(draft, scopeDocuments.indexOf(draft)) : undefined}
              kernelRevision={kernelLanguage && kernelPort?.revisions[kernelLanguage]}
              loadObject={kernelPort && kernelLanguage ? lookup => kernelPort.load(kernelLanguage, lookup) : undefined}
              runtimeErrorLine={activePane ? runtimeIssue?.line : undefined}
              inline={inlineCompletion} autoInline={automaticInlineFor === id}
              reportInline={status => {
                if (store.current(scopeKey)?.id !== id || currentScope.current !== scopeKey) return
                setInlineResult(status ? { id, status } : undefined)
              }}
              onCommands={() => { activate(); openTool('commands', id) }}
              onSearchProject={() => { activate(); openTool('project', id) }}
              onSave={() => { activate(); void save(id) }} onRun={mode => { activate(); void run(id, mode) }} />
          </EditorScriptContextMenu>
        </div>
      })}
    </div>
    {multipleRanges ? <div className="code-editor-selection" role="status">
      {tf('当前有 {0} 个光标或选区', rangeCount)}
    </div> : null}
    {selected && (onAsk || rewrite) ? <div className="code-editor-selection">
      <span>{tf("已选 {0} 个字符", doc.selection!.text.length)}</span>
      {onAsk ? <Button variant="ghost" size="sm" onClick={() => ask()}>{t("带入对话")}</Button> : null}
      {rewrite ? <Button variant="ghost" size="sm" disabled={!canRewrite} onClick={openRewrite}>{t('AI 选区改写')}</Button> : null}
    </div> : null}
    <footer className="code-editor-footer">
      <span>{doc.text === doc.savedText ? t("已保存") : t("未保存修改")}</span>
      <Button variant="ghost" size="sm" aria-label={t("跳转到行")} onClick={() => editor.current && gotoLine(editor.current)}>
        L{doc.selection?.fromLine ?? 1}{selected && doc.selection?.toLine !== doc.selection?.fromLine ? '–' + doc.selection?.toLine : ''}
      </Button>
      <Button variant="ghost" size="sm" onClick={() => editor.current && openSearchPanel(editor.current)}>{t("查找替换")}</Button>
      {analyzeCode && !runReason && !doc.scope.owner.connectionId ? <Button variant="ghost" size="sm"
        aria-expanded={analysisFor === doc.id} onClick={() => setAnalysisFor(current => current === doc.id ? undefined : doc.id)}>
        {t("解释器分析")}
      </Button> : null}
      {debugAvailable ? <Button variant="ghost" size="sm" aria-expanded={debugFor === doc.id}
        onClick={() => setDebugFor(current => current === doc.id ? undefined : doc.id)}>{t("断点调试")}</Button> : null}
      {canRecover ? <Button size="sm" variant="ghost" aria-expanded={recoveryOpen} onClick={() => setOpenRecoveryFor(recoveryOpen ? undefined : doc.id)}>{t("草稿版本")}</Button> : null}
      {onAttachEnvironment && !runReason ? <Button size="sm" variant="ghost" disabled={readingEnvironment || doc.running || doc.saving}
        onClick={() => void attachEnvironment()}>{readingEnvironment ? t("正在读取内核环境…") : t("带入环境摘要")}</Button> : null}
      {!runReason && doc.scope.sessionId ? <EditorExperimentRecords key={doc.id} doc={doc} cells={cells} store={store} /> : null}
      <Button size="sm" variant="ghost" aria-expanded={doc.outputOpen} onClick={() => store.toggleOutput(doc.id)}>{t("运行结果")}</Button>
    </footer>
    {analyzeCode && !runReason && analysisFor === doc.id && !doc.scope.owner.connectionId ?
      <EditorCodeAnalysis key={'analysis:' + doc.id} doc={doc} analyze={analyzeCode} cursor={editorCursor} jump={jumpToAnalysis} complete={completeAnalysis} /> : null}
    {previewRename && language === 'python' && !runReason && analysisFor === doc.id && !doc.scope.owner.connectionId ?
      <EditorCodeRename key={'rename:' + doc.id} doc={doc} cursor={editorCursor} preview={previewRename} open={path => store.openFile(doc.scope, path)}
        apply={(source, changes) => store.applyWorkspaceRename(source, changes, change => {
          const view = editor.current
          if (currentId.current !== source.id || currentScope.current !== scopeKey ||
            !view || view.composing || view.state.sliceDoc() !== source.text) {
            throw new Error(t("相关脚本或草稿已变化，请重新预览改名"))
          }
          if (change) view.dispatch({
            changes: { from: 0, to: view.state.doc.length, insert: change.after },
            annotations: isolateHistory.of('full'), userEvent: 'input.rename',
          })
        })} /> : null}
    {debugCode && debugAvailable && debugFor === doc.id ?
      <EditorCodeDebug key={'debugger:' + doc.id} doc={doc} debug={debugCode} cursor={editorCursor} showLine={line => {
        const view = editor.current
        if (!view || line > view.state.doc.lines) return
        view.dispatch({ selection: EditorSelection.cursor(view.state.doc.line(line).from), scrollIntoView: true })
      }} /> : null}
    {loadExecutionEnvironment && !runReason ? <ScriptResearchArchiveActions key={'archive:' + doc.id} doc={doc} store={store}
      cells={cells} onVerify={onVerify} loadEnvironment={loadExecutionEnvironment} /> : null}
    {recoveryOpen ? <CodeDraftRecoveryPanel key={'recovery:' + doc.id} doc={doc} onRestore={draft => {
      const id = store.openSource(doc.scope, crypto.randomUUID(), draft.text, draft.language)
      store.setDraftPath(id, recoveredDraftName(draft))
      setOpenRecoveryFor(undefined)
    }} /> : null}
    {notice ? <p className="code-editor-note" role="status">{notice}</p> : null}
    {editPreview && editPreview.request.scopeKey === scopeKey && editPreview.request.documentId === doc.id ? <CodeEditorDiff key={editPreview.request.id} request={editPreview.request} code={editPreview.code} targetLabel={doc.path ?? editPreview.request.label} onApply={applyAI}
      canRun={!runReason && !savingRun && !doc.running && !doc.saving && !repairProgress}
      canRedraw={!!onRedrawPlot && canReplayPlot(editPreview.request, editPreview.code)} onClose={() => store.closeEditReview()} problem={store.editProblem(editPreview.request.id, scopeKey) ?? editApplyError} /> : null}
    {dataWriteback?.id === doc.id ? createPortal(
      <ConfirmDialog request={dataWriteback.request} onCancel={() => setDataWriteback(undefined)} />, document.body,
    ) : null}
    {doc.lastRun && doc.lastRun.snapshot !== doc.text ? <p className="code-editor-note code-editor-stale" role="status">{t("代码已修改，结果待更新")}</p> : null}
    {savingRun && <RemoteRunStatus phase="saving" since={savingRun.since} script={false}/>}
    {progress && <RemoteRunStatus phase={progress.phase} since={progress.since} script={progress.mode==="script"}/>}
    {doc.outputOpen ? <section className="code-editor-output" aria-label={t("运行结果")}>
      <header>
        {onRevealRun && cell && !doc.running ? <Button size="sm" variant="ghost"
          onClick={() => onRevealRun(cell.outputs.at(-1)?.id ?? cell.id)}>{t("定位对话结果")}</Button> : null}
        {doc.running && doc.lastRun && onInterrupt && progress?.phase !== "recording" ? <Button size="sm" onClick={() => void onInterrupt(doc.lastRun!.language).catch(error => { if (currentId.current === doc.id) setLocalError(String(error)) })}>{t("中断")}</Button> : null}</header>
      {doc.running && !progress ? <p role="status">{t("正在当前会话内核中执行…")}</p> : null}
      {analysis && step && !step.failed && doc.savedText === doc.text && !doc.running && !step.stale &&
        step.version === doc.version && !doc.lastRun?.selection ?
        <div className="ce-results"><StepOutputs key={step.execution} links={analysis} step={step} /></div> : null}
      {analysis && step && <Dependencies key={doc.id} api={analysis} step={step}
        disabled={step.failed || step.stale || doc.saving || doc.running || doc.text !== doc.savedText || doc.version !== step.version} />}
      <ScriptExecutionHistory key={doc.id} store={store} documentId={doc.id} cells={cells} />
      {!doc.lastRun ? <p className="hint">{t("运行后在这里查看输出")}</p> : null}
      <KernelPlotGallery key={scopeKey} cells={cells} onLocate={source => {
        if (currentScope.current !== scopeKey) return
        setTool(undefined)
        store.openExecutionSource(doc.scope, source)
      }} />
      {cell?.progress?.mode === "script" && <p className="hint">{t("独立 Python 脚本输出")}</p>}
      {cell?.outputs.filter(output => !isKernelPlotOutput(output)).map(output => <KernelOutputRow key={output.id} item={output} interrupted={cell.interrupted === true} />)}
      {runtimeRevision && runtimeIssue && language && cell && kernelObjects ? <ScriptRuntimeNameHints
        key={runtimeRevision} revision={runtimeRevision} language={language} code={cell.code}
        error={runtimeIssue.error} load={kernelObjects.load}
      /> : null}
      {runtimeIssue?.line ? <Button size="sm" variant="ghost" onClick={jumpToRuntimeError}>
        {tf('转到报错行 L{0}', runtimeIssue.line)}
      </Button> : cell?.status === 'error' ? <p className="field-error">{t("执行失败，请检查当前会话中的错误详情")}</p> : null}
      {cell?.interrupted ? <p>{t("（已中断）")}</p> : null}
      {cell?.status === 'ok' && !cell.outputs.length ? <p className="hint">{t("执行完成，无输出")}</p> : null}
      {!doc.running && doc.lastRun?.cellId && !cell ? <p className="hint">{t("执行已记录，正在同步输出")}</p> : null}
    </section> : null}
  </section>
}
