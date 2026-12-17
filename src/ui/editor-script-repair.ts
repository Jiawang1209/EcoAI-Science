import { isolateHistory } from '@codemirror/commands'
import { EditorSelection, type EditorState } from '@codemirror/state'
import type { EditorView } from '@codemirror/view'
import type { Cell } from '../protocol/notebook-cells.js'
import { SELECTION_INSTRUCTION_LENGTH, type SelectionRewriteRequest } from '../protocol/selection-rewrite.js'
import { stripAnsi } from './ansi.js'
import type { SelectionRewritePort } from './editor-selection-rewrite.js'
import { rewriteCandidate, selectionRewriteSource } from './editor-selection-rewrite-model.js'
import { t } from './i18n/index.js'
import type { CodeDocument, CodeEditorStore, CodeSelection } from './state/code-editor.js'

export const REPAIR_RETRIES = 3
export type RepairProgress = { attempt: number; phase: 'running' | 'repairing' | 'waiting' }

const term = String.raw`(?:[A-Za-z]\w*|\d{1,16}(?:\.\d{1,16})?)`
const arithmetic = new RegExp(String.raw`^[+-]?${term}(?:[ \t]*[+*/-][ \t]*${term})*$`)
const reserved = /\b(?:import|from|del|global|return|raise|yield|quit|exit|break|next|pass|if|else|for|while|repeat|function)\b/

export function isRepairableScript(code: string, language: 'python' | 'R') {
  if (!code.trim() || code.length > 2_000) return false
  const lines = code.trim().split(/\r?\n/)
  if (lines.length > 12) return false
  return lines.every(raw => {
    let line = raw.trim()
    if (!line) return true
    const assignment = /^([A-Za-z]\w*)\s*(=|<-)\s*/.exec(line)
    if (assignment) {
      if ((assignment[2] === '<-' && language !== 'R') || reserved.test(assignment[1]!) || assignment[1] === 'print') return false
      line = line.slice(assignment[0].length)
    }
    const output = !assignment && /^print\(([^()]*)\)$/.exec(line)
    if (output) line = output[1]!.trim()
    return arithmetic.test(line) && !reserved.test(line)
  })
}

function executionSelection(state: EditorState, from: number, to: number): CodeSelection {
  return { from, to, text: state.sliceDoc(from, to), fromLine: state.doc.lineAt(from).number,
    toLine: state.doc.lineAt(Math.max(from, to - 1)).number }
}

async function waitForRepairCell(cells: () => readonly Cell[], id: string, signal: AbortSignal) {
  const deadline = Date.now() + 15_000
  while (!signal.aborted && Date.now() < deadline) {
    const cell = cells().find(item => item.id === id && item.status !== 'running')
    if (cell) return cell
    await new Promise<void>(resolve => setTimeout(resolve, 75))
  }
  signal.throwIfAborted()
  throw new Error(t('未取得执行结果，自动调试已停止'))
}

export function repairInstruction(cell: Cell, arithmeticOnly = true) {
  const error = cell.outputs.findLast(item => item.output.kind === 'error')?.output
  if (error?.kind !== 'error' || error.ename === 'KeyboardInterrupt') return
  const instruction = 'Repair only this failed kernel fragment. ' + (arithmeticOnly
    ? 'Return only the corrected code with simple arithmetic, assignments and print. '
    : 'Preserve indentation, inputs and scientific intent. Return the complete replacement fragment without prose. ') + 'Kernel error: '
  return instruction + stripAnsi(error.ename + ': ' + error.evalue).slice(0, SELECTION_INSTRUCTION_LENGTH - instruction.length)
}

export async function runScriptRepair({ draft, view, store, current, cells, port, signal, progress }: {
  draft: CodeDocument
  view: EditorView
  store: CodeEditorStore
  current: () => CodeDocument | undefined
  cells: () => readonly Cell[]
  port: SelectionRewritePort
  signal: AbortSignal
  progress: (progress: RepairProgress) => void
}) {
  const { language, scope } = draft
  if (scope.kind !== 'native' || !scope.sessionId || scope.owner.connectionId ||
      (language !== 'python' && language !== 'R')) return
  let expected = view.state
  if (expected.selection.ranges.length !== 1) throw new Error(t('请只保留一个光标或选区'))
  const isSelection = !expected.selection.main.empty
  let priorCell: string | undefined
  const liveDraft = () => {
    signal.throwIfAborted()
    const live = current()
    const state = view.state
    if (!live || live.id !== draft.id || live.scope.key !== scope.key ||
        live.path !== draft.path || live.draftPath !== draft.draftPath || live.version !== draft.version ||
        live.reloadRevision !== draft.reloadRevision || live.running || live.saving || state.readOnly || view.composing ||
        state.doc !== expected.doc || !state.selection.eq(expected.selection) || state.sliceDoc() !== live.text ||
        (priorCell && live.lastRun?.cellId !== priorCell)) {
      throw new Error(t('脚本或选区已变化，自动调试已停止'))
    }
    return live
  }
  for (let attempt = 0; attempt <= REPAIR_RETRIES; attempt++) {
    const live = liveDraft()
    const { from, to } = isSelection ? expected.selection.main : { from: 0, to: expected.doc.length }
    const range = executionSelection(expected, from, to)
    if (!isRepairableScript(range.text, language)) {
      throw new Error(t('自动调试支持简单赋值、四则运算和 print，请手动运行其他代码'))
    }
    progress({ attempt, phase: 'running' })
    const id = await store.run(live.id, isSelection ? range : undefined)
    if (!id) throw new Error(t('未取得执行结果，自动调试已停止'))
    priorCell = id
    liveDraft()
    progress({ attempt, phase: 'waiting' })
    const cell = await waitForRepairCell(cells, id, signal)
    const latest = liveDraft()
    if (cell.who !== 'you' || cell.language !== language || cell.code !== range.text) {
      throw new Error(t('未取得执行结果，自动调试已停止'))
    }
    if (cell.interrupted) return
    if (cell.status === 'ok') return attempt
    const instruction = repairInstruction(cell)
    if (!instruction || attempt === REPAIR_RETRIES) throw new Error(t('自动调试已停止，请检查运行结果'))
    const selected = expected.update({ selection: EditorSelection.single(from, to) }).state
    const source = selectionRewriteSource(selected, latest)
    const request: SelectionRewriteRequest = {
      ...source.context, requestId: crypto.randomUUID(), instruction, prefix: '', suffix: '', related: [],
      clipped: from > 0 || to < expected.doc.length,
    }
    const cancel = () => {
      void port.progress({ sessionId: request.sessionId, requestId: request.requestId, stop: true }).catch(() => {})
    }
    progress({ attempt, phase: 'repairing' })
    signal.addEventListener('abort', cancel, { once: true })
    let reply: { text: string }
    try {
      signal.throwIfAborted()
      reply = await port.suggest(request)
    } finally {
      signal.removeEventListener('abort', cancel)
    }
    liveDraft()
    if (cells().findLast(item => item.languageKnown && item.language === language)?.id !== id) {
      throw new Error(t('内核已执行其他代码，自动调试已停止'))
    }
    const candidate = rewriteCandidate(reply.text, source)
    if (candidate.review || !isRepairableScript(candidate.replacement, language)) {
      throw new Error(t('建议超出自动执行范围，请手动检查'))
    }
    const insert = view.state.toText(candidate.replacement)
    const selection = isSelection ? EditorSelection.range(from, from + insert.length) : EditorSelection.cursor(from)
    view.dispatch({ changes: { from, to, insert }, selection, annotations: isolateHistory.of('full'),
      userEvent: 'input.aiRepair' })
    expected = view.state
  }
}
