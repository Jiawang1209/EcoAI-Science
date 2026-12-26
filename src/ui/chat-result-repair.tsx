import { CodeLines } from "./code-lines.js"
import { EditorSelection, EditorState } from '@codemirror/state'
import { useEffect, useRef, useState } from 'react'
import type { KernelVariableContext } from '../protocol/kernel-variable-context.js'
import type { ExecutionCell } from './execution-reproduction-pack.js'
import type { SelectionRewritePort } from './editor-selection-rewrite.js'
import { isRepairableScript, repairInstruction } from './editor-script-repair.js'
import { rewriteCandidate, selectionRewriteSource } from './editor-selection-rewrite-model.js'
import { t } from './i18n/index.js'
import { Button } from './primitives.js'
import { matchesRepairDraft, type CodeDocument, type CodeEditorStore, type CodeSelection, type EditorScope } from './state/code-editor.js'

export interface ChatResultRepairPort extends SelectionRewritePort {
  scope: EditorScope
  store: CodeEditorStore
  current: (cell: ExecutionCell) => boolean
  guard: (cell: ExecutionCell) => Promise<KernelVariableContext | undefined>
  show: () => void
}

interface RepairProposal {
  draft: CodeDocument
  create: boolean
  after: string
  selection: CodeSelection
}

const appliedRepairs = new WeakMap<CodeEditorStore, Map<string, {
  proposal: RepairProposal
  draft: CodeDocument
}>>()

export function ChatResultRepair({ cell, port }: { cell: ExecutionCell; port: ChatResultRepairPort }) {
  const { scope, store } = port
  const key = JSON.stringify([scope.key, cell.id])
  const [proposal, setProposal] = useState(() => appliedRepairs.get(store)?.get(key)?.proposal)
  const [applied, setApplied] = useState(() => appliedRepairs.get(store)?.get(key)?.draft)
  const [phase, setPhase] = useState<'suggesting' | 'running'>()
  const [notice, setNotice] = useState('')
  const pending = useRef<{ requestId?: string } | undefined>(undefined)
  const sessionId = scope.sessionId!
  const canRepair = cell.code.trim() && !cell.code.startsWith('# inspect_data') && repairInstruction(cell, false) && port.current(cell)
  const canAuto = Boolean(canRepair && isRepairableScript(cell.code, cell.language))

  function cancel() {
    const requestId = pending.current?.requestId
    pending.current = undefined
    if (requestId) void port.progress({ sessionId, requestId, stop: true }).catch(() => {})
  }
  useEffect(() => () => cancel(), [scope.key, cell.id])

  function requireCurrent() {
    if (!port.current(cell)) throw new Error(t('内核已执行其他代码，修复已停止'))
  }
  async function sessionGuard() {
    const guard = await port.guard(cell)
    requireCurrent()
    if (!guard) throw new Error(t('内核已执行其他代码，修复已停止'))
    return guard
  }
  function remember(fix: RepairProposal, draft: CodeDocument) {
    const repairs = appliedRepairs.get(store) ?? new Map()
    repairs.set(key, { proposal: fix, draft })
    if (repairs.size > 8) repairs.delete(repairs.keys().next().value!)
    appliedRepairs.set(store, repairs)
    setApplied(draft)
  }
  function apply(fix: RepairProposal) {
    requireCurrent()
    const next = store.updateRepairDraft(fix.draft, fix.after, fix.create)
    remember(fix, next)
    return next
  }
  async function run(fix: RepairProposal, next: CodeDocument, guard: KernelVariableContext) {
    requireCurrent()
    if (!matchesRepairDraft(next, store.$documents.get()[next.id])) throw new Error(t('修复期间脚本已变化，请重新检查'))
    const id = await store.run(next.id, fix.selection, guard)
    const current = store.$documents.get()[next.id]
    if (id && current?.lastRun?.cellId === id && current.text === next.text && current.version === next.version &&
        current.path === next.path && current.draftPath === next.draftPath) remember(fix, current)
    return id
  }

  async function suggest(automatic: boolean) {
    if (!canRepair || pending.current || (automatic && !canAuto)) return
    const job = { requestId: crypto.randomUUID() }
    pending.current = job
    setPhase('suggesting')
    setNotice('')
    try {
      requireCurrent()
      const target = store.executionRepairDraft(scope, cell)
      if (!target) throw new Error(t('修复期间脚本已变化，请重新检查'))
      const { draft, from, create } = target
      const state = EditorState.create({
        doc: draft.text,
        extensions: [EditorState.lineSeparator.of(draft.text.includes('\r\n') ? '\r\n' : '\n')],
      })
      const to = from + state.toText(cell.code).length
      if (to > state.doc.length || state.sliceDoc(from, to) !== cell.code) {
        throw new Error(t('修复期间脚本已变化，请重新检查'))
      }
      const selected = state.update({ selection: EditorSelection.single(from, to) }).state
      const source = selectionRewriteSource(selected, draft)
      const guard = automatic ? await sessionGuard() : undefined
      if (pending.current !== job) return
      const response = await port.suggest({
        ...source.context, requestId: job.requestId, instruction: repairInstruction(cell, automatic)!,
        prefix: '', suffix: '', related: [], clipped: from > 0 || to < state.doc.length,
      })
      if (pending.current !== job) return
      requireCurrent()
      if (!create && !matchesRepairDraft(draft, store.$documents.get()[draft.id])) {
        throw new Error(t('修复期间脚本已变化，请重新检查'))
      }
      const result = rewriteCandidate(response.text, source)
      if (result.ambiguous) throw new Error(t('模型没有返回可应用的代码'))
      const fix = {
        draft, create, after: state.sliceDoc(0, from) + result.replacement + state.sliceDoc(to),
        selection: {
          from, to: from + state.toText(result.replacement).length, text: result.replacement,
          fromLine: state.doc.lineAt(from).number,
        },
      }
      setProposal(fix)
      if (guard && !result.review && isRepairableScript(result.replacement, cell.language)) {
        setPhase('running')
        await run(fix, apply(fix), guard)
        if (pending.current === job) setNotice(t('修复片段已重跑，结果显示在对话中'))
      } else if (automatic) setNotice(t('建议超出自动执行范围，请确认修复片段'))
    } catch (error) {
      if (pending.current === job) setNotice(error instanceof Error ? error.message : String(error))
    } finally {
      if (pending.current === job) {
        pending.current = undefined
        setPhase(undefined)
      }
    }
  }

  async function rerun(fix: RepairProposal, next: CodeDocument) {
    if (pending.current) return
    const job = {}
    pending.current = job
    setPhase('running')
    setNotice('')
    try {
      const guard = await sessionGuard()
      if (pending.current === job) await run(fix, next, guard)
    } catch (error) {
      if (pending.current === job) setNotice(error instanceof Error ? error.message : String(error))
    } finally {
      if (pending.current === job) {
        pending.current = undefined
        setPhase(undefined)
      }
    }
  }

  function applyOrUndo(fix: RepairProposal, undo?: CodeDocument) {
    try {
      setNotice('')
      if (undo) {
        store.updateRepairDraft(undo, fix.draft.text)
        appliedRepairs.get(store)?.delete(key)
        setApplied(undefined)
        setProposal(undefined)
      } else apply(fix)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : String(error))
    }
  }

  if (!canRepair && !phase && !proposal && !notice) return null
  return <div className="chat-result-repair">
    <div className="execution-reproduction-entry">
      {phase === 'suggesting' ? <Button size="sm" variant="ghost" onClick={() => {
        cancel()
        setPhase(undefined)
        setNotice(t('已终止修复建议'))
      }}>{t('终止修复建议')}</Button> : null}
      {canRepair && !phase && !proposal ? <>
        <Button size="sm" variant="ghost" onClick={() => void suggest(false)}>{t('AI 修复')}</Button>
        {canAuto ? <Button size="sm" variant="ghost" onClick={() => void suggest(true)}>{t('修复并重跑一次')}</Button> : null}
      </> : null}
      {proposal && !applied && !phase ? <>
        {canRepair ? <Button size="sm" onClick={() => applyOrUndo(proposal)}>{t('应用修复片段')}</Button> : null}
        <Button size="sm" variant="ghost" onClick={() => { setProposal(undefined); setNotice('') }}>{t('取消')}</Button>
      </> : null}
      {proposal && applied && !phase ? <>
        {canRepair ? <Button size="sm" onClick={() => void rerun(proposal, applied)}>{t('运行修复后的代码')}</Button> : null}
        <Button size="sm" variant="ghost" onClick={() => {
          store.activateDocument(scope.key, applied.id)
          port.show()
        }}>{t('查看修复后的草稿')}</Button>
        <Button size="sm" variant="ghost" onClick={() => applyOrUndo(proposal, applied)}>{t('撤回本次修复')}</Button>
      </> : null}
    </div>
    {proposal ? <details className="chat-repair-preview" open={!applied}>
      <summary>{t('查看修复片段')}</summary>
      <pre data-wrap="true"><code><CodeLines text={proposal.selection.text} /></code></pre>
    </details> : null}
    {notice ? <p className="hint" role="status">{notice}</p> : null}
  </div>
}
