import type { EditorState, Text } from '@codemirror/state'
import {
  SELECTION_CONTEXT_LENGTH, SELECTION_REWRITE_LENGTH, type SelectionRewriteRequest,
} from '../protocol/selection-rewrite.js'
import type { CodeDocument } from './state/code-editor.js'
import { scriptOutline } from './script-outline.js'
import { scriptEditDiff } from './code-editor-ai.js'
import { t } from './i18n/index.js'

type SourceContext = Omit<SelectionRewriteRequest, 'requestId' | 'instruction'>
export interface SelectionRewriteSource {
  draft: CodeDocument
  buffer: Text
  from: number
  to: number
  context: SourceContext
}
export type SelectionRewriteCandidate = ReturnType<typeof rewriteCandidate>

export function selectionRewriteSource(state: EditorState, draft: CodeDocument): SelectionRewriteSource {
  const { language, scope } = draft
  const { doc, selection } = state
  const { from, to } = selection.main
  if (!scope.sessionId || (language !== 'python' && language !== 'R') ||
      selection.ranges.length !== 1 || selection.main.empty) {
    throw new Error(t('请先选择要修改的代码'))
  }
  if (to - from > SELECTION_REWRITE_LENGTH) throw new Error(t('选中的代码过长，请缩小范围'))
  const selected = state.sliceDoc(from, to)
  if (!selected.trim()) throw new Error(t('请先选择要修改的代码'))
  if (selected.length > SELECTION_REWRITE_LENGTH) throw new Error(t('选中的代码过长，请缩小范围'))
  const prefix = state.sliceDoc(Math.max(0, from - SELECTION_CONTEXT_LENGTH), from).slice(-SELECTION_CONTEXT_LENGTH)
  const suffix = state.sliceDoc(to, Math.min(doc.length, to + SELECTION_CONTEXT_LENGTH)).slice(0, SELECTION_CONTEXT_LENGTH)
  const names = new Set(selected.match(/[\p{L}_.][\p{L}\d_.]*/gu))
  const related: string[] = []
  if (doc.length < 150_000) {
    const firstLine = doc.lineAt(from).number
    for (const symbol of scriptOutline(state, language) ?? []) {
      const enclosing = symbol.line <= firstLine && firstLine <= symbol.end
      if (symbol.kind === 'section' || (!enclosing && !names.has(symbol.name))) continue
      const line = doc.line(symbol.line)
      if (line.from >= from - SELECTION_CONTEXT_LENGTH && line.to <= to + SELECTION_CONTEXT_LENGTH) continue
      related.push(line.text.slice(0, 300))
      if (related.length === 6) break
    }
  }
  return {
    draft, buffer: doc, from, to,
    context: { sessionId: scope.sessionId, language, selected, prefix, suffix, related, clipped: from > SELECTION_CONTEXT_LENGTH || doc.length - to > SELECTION_CONTEXT_LENGTH },
  }
}

export function rewriteSourceCurrent(source: SelectionRewriteSource, view: EditorState, draft: CodeDocument) {
  const { from, to } = view.selection.main
  return view.doc === source.buffer && from === source.from && to === source.to && view.selection.ranges.length === 1 &&
    draft.id === source.draft.id && draft.scope.key === source.draft.scope.key &&
    draft.path === source.draft.path && draft.draftPath === source.draft.draftPath &&
    draft.version === source.draft.version && draft.text === source.draft.text && !draft.running && !draft.saving
}

export function rewriteCandidate(raw: string, source: SelectionRewriteSource) {
  const { selected, language } = source.context
  const fence = /^\s*```([a-z0-9_+-]*)[ \t]*\r?\n([\s\S]*?)\r?\n[ \t]*```\s*$/i.exec(raw)
  const tag = fence?.[1]?.toLowerCase()
  const compatible = !tag || (language === 'R' ? tag === 'r' : /^(py|python3?)$/.test(tag))
  let replacement = (fence?.[2] ?? raw).replace(/\r\n?/g, '\n')
  if (!replacement.trim()) throw new Error(t('模型没有返回可应用的代码'))
  if (selected.endsWith('\n')) {
    if (!replacement.endsWith('\n')) replacement += '\n'
  } else if (replacement.endsWith('\n')) replacement = replacement.slice(0, -1)
  if (source.draft.text.includes('\r\n')) replacement = replacement.replace(/\n/g, '\r\n')
  if (replacement === selected) throw new Error(t('AI 回复与原脚本相同，没有可应用的修改'))
  const large = source.buffer.lines > 9_000 || source.draft.text.length > 250_000
  // CodeMirror keeps CRLF as one position. Use its logical offsets for the edit and
  // translate the preceding line breaks only when constructing a full-file diff.
  const offset = source.from + (source.draft.text.includes('\r\n') ? source.buffer.lineAt(source.from).number - 1 : 0)
  const after = source.draft.text.slice(0, offset) + replacement + source.draft.text.slice(offset + selected.length)
  const lines = large ? scriptEditDiff(selected, replacement) : scriptEditDiff(source.draft.text, after)
  const removed = lines.filter(line => line.kind === 'del').length
  const retained = lines.filter(line => line.kind === 'context').length
  const needsReview = removed >= 20 || (removed >= 4 && removed >= retained) || (removed >= 2 && !retained)
  const ambiguous = raw.includes('```') && (!fence || !compatible || replacement.includes('```'))
  return { replacement, lines, ambiguous, review: needsReview || ambiguous }
}
