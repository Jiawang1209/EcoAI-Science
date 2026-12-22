import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { reviewedExecution, scriptDiffBlockStarts, scriptEditDiff, scriptEditResult, type ScriptEditRequest, type ScriptDiffLine } from './code-editor-ai.js'
import { Button } from './primitives.js'
import { 关闭图标 } from './icons.js'
import { t, tf } from './i18n/index.js'

/** Keep three lines around each change. Hidden rows are never removed from the candidate. */
export function DiffLines({ lines, decision }: {
  lines: ScriptDiffLine[]
  decision?: { omitted: number[]; disabled?: boolean; update: (values: number[]) => void }
}) {
  const [full, setFull] = useState(false)
  const [current, setCurrent] = useState(0)
  const container = useRef<HTMLDivElement>(null)
  const { blocks, rows } = useMemo(() => {
    const blocks = scriptDiffBlockStarts(lines)
    const rows: (number | { hidden: number })[] = []
    for (let i = 0; i < lines.length;) {
      if (lines[i]!.kind !== 'context') {
        rows.push(i++)
        continue
      }
      const start = i
      while (i < lines.length && lines[i]!.kind === 'context') i++
      const left = start === 0 ? start : start + 3
      const right = i === lines.length ? i : i - 3
      for (let j = start; j < i;) {
        if (!full && j === left && right - left > 1) {
          rows.push({ hidden: right - left })
          j = right
        } else rows.push(j++)
      }
    }
    return { blocks, rows }
  }, [lines, full])
  const position = Math.min(current, Math.max(0, blocks.length - 1))
  useEffect(() => {
    container.current?.querySelector<HTMLElement>(`[data-row="${blocks[position]}"]`)?.scrollIntoView?.({ block: 'center' })
  }, [position, blocks])
  const omitted = new Set<number>()
  for (const start of decision?.omitted ?? []) {
    for (let index = start; index < lines.length && lines[index]?.kind !== 'context'; index++) omitted.add(index)
  }
  const toggle = full || rows.length < lines.length
  return <>
    {toggle || blocks.length > 1 || (decision && blocks.length > 0) ? <div className="code-editor-diff-nav">
      {blocks.length > 1 ? <>
        <Button size="sm" variant="ghost" disabled={position === 0} onClick={() => setCurrent(position - 1)}>{t("前一处变更")}</Button>
        <span aria-live="polite">{position + 1} / {blocks.length}</span>
        <Button size="sm" variant="ghost" disabled={position + 1 === blocks.length} onClick={() => setCurrent(position + 1)}>{t("后一处变更")}</Button>
      </> : null}
      {decision && blocks.length > 0 ? <label className="code-project-hunk">
        <input type="checkbox" disabled={decision.disabled === true} checked={!decision.omitted.includes(blocks[position]!)}
          onChange={event => decision.update(event.target.checked
            ? decision.omitted.filter(block => block !== blocks[position]) : [...decision.omitted, blocks[position]!])} />
        {tf("采用第 {0} 处变更（共 {1} 处）", position + 1, blocks.length)}
      </label> : null}
      {toggle ? <Button size="sm" variant="ghost" onClick={() => setFull(!full)}>{full ? t("折叠未改行") : t("显示完整代码")}</Button> : null}
    </div> : null}
    <div ref={container} className="code-editor-diff-lines" tabIndex={0}>
      {rows.map((row, index) => {
        if (typeof row !== 'number') return <div key={'gap-' + index} className="code-editor-diff-gap">{tf("已折叠 {0} 行未改代码", row.hidden)}</div>
        const line = lines[row]!
        return <div key={row} data-row={row} data-omitted={omitted.has(row) || undefined} className="code-editor-diff-line" data-kind={line.kind} data-current={row === blocks[position] || undefined}>
          <span className="code-editor-diff-number">{line.oldLine ?? ''}</span>
          <span className="code-editor-diff-number">{line.newLine ?? ''}</span>
          <span className="code-editor-diff-sign">{line.kind === 'add' ? '+' : line.kind === 'del' ? '−' : ' '}</span>
          <code className="code-editor-diff-text">{line.text || ' '}</code>
        </div>
      })}
    </div>
  </>
}

export function DraftChangeReview({ title, detail, lines, confirmLabel, adopt, close }: {
  title: string; detail?: string; lines: ScriptDiffLine[]; confirmLabel: string; adopt: () => void; close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [problem, setProblem] = useState('')
  useEffect(() => {
    const opener = document.activeElement
    const modal = dialog.current!
    modal.showModal()
    return () => {
      modal.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [])
  return createPortal(<dialog ref={dialog} className="code-editor-diff" aria-label={title}
    onCancel={event => { event.preventDefault(); close() }}>
    <header>
      <strong>{title}{detail ? ' · ' + detail : null}</strong>
      <Button size="sm" variant="ghost" onClick={close}>{t('取消')}</Button>
    </header>
    <DiffLines lines={lines} />
    {problem ? <p role="alert" className="field-error">{problem}</p> : null}
    <footer><Button size="sm" variant="primary" onClick={() => {
      try { adopt(); close() } catch (error) { setProblem(error instanceof Error ? error.message : String(error)) }
    }}>{confirmLabel}</Button></footer>
  </dialog>, document.body)
}


/** Review changes to an existing draft and offer replay for eligible figure edits. */
export function CodeEditorDiff({ request, code, onApply, onClose, problem, targetLabel, canRedraw, canRun }: {
  request: ScriptEditRequest
  code: string
  onApply: (mode: 'document' | 'selection', redraw?: boolean, omitted?: number[], execute?: boolean) => void
  canRun?: boolean
  canRedraw?: boolean | undefined
  onClose: () => void
  problem?: string | undefined
  targetLabel?: string | undefined
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [mode, setMode] = useState<'document' | 'selection'>('document')
  const [omitted, setOmitted] = useState<number[]>([])
  useEffect(() => { setMode('document'); setOmitted([]) }, [request.id, code])
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
    // Lazy highlighting can replace the trigger's inner subtree while this modal is open.
    const openerBlock = opener?.closest<HTMLElement>('[data-code-highlighted]')
    const node = dialog.current
    node?.showModal()
    return () => {
      node?.close()
      const target = opener?.isConnected ? opener : openerBlock?.isConnected
        ? openerBlock.querySelector<HTMLButtonElement>('button.code-edit-action:not(:disabled)') : undefined
      target?.focus()
    }
  }, [])
  const review = useMemo(() => {
    try {
      const candidate = scriptEditResult(request, code, mode)
      const lines = scriptEditDiff(request.baseline, candidate)
      return {
        lines,
        target: canRun && !canRedraw ? reviewedExecution(request, candidate, mode) : undefined,
        added: lines.filter(line => line.kind === 'add').length,
        deleted: lines.filter(line => line.kind === 'del').length,
        changed: candidate !== request.baseline,
      }
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) }
    }
  }, [request, code, mode, canRun, canRedraw])
  const failure = problem ?? review.error
  const target = omitted.length ? undefined : review.target
  const blockCount = review.lines ? scriptDiffBlockStarts(review.lines).length : 0
  const unavailable = Boolean(omitted.length >= blockCount || failure || !review.changed || !((review.added ?? 0) + (review.deleted ?? 0)))
  const fromLine = request.selection.fromLine ?? request.baseline.slice(0, request.selection.from).split('\n').length
  const toLine = request.selection.toLine ?? fromLine + request.selection.text.split('\n').length - 1
  return createPortal(<dialog ref={dialog} className="code-editor-diff" aria-label={t("审阅脚本修改")}
    onCancel={event => { event.preventDefault(); onClose() }}
    onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <header>
      <strong>{t("审阅脚本修改")}</strong>
      <Button variant="ghost" size="icon" aria-label={t("收起差异预览")} onClick={onClose}><关闭图标 /></Button>
    </header>
    <div className="code-editor-diff-meta">
      <span>{tf("修改目标：{0}", targetLabel ?? request.label)}</span>
      <span>{request.source === 'linked' ? t("基于发送时的完整草稿") :
        request.source === 'insert' ? tf('插入位置 L{0}', fromLine) : tf("原选区：L{0}–{1}", fromLine, toLine)}</span>
    </div>
    {!request.source ? <fieldset className="code-editor-diff-modes">
      <legend>{t("应用范围")}</legend>
      <label>
        <input type="radio" name={`script-edit-mode-${request.id}`} checked={mode === 'document'} onChange={() => { setOmitted([]); setMode('document') }} />
        {t("更新完整脚本")}
      </label>
      <label>
        <input type="radio" name={`script-edit-mode-${request.id}`} checked={mode === 'selection'} onChange={() => { setOmitted([]); setMode('selection') }} />
        {t("仅替换所选代码")}
      </label>
    </fieldset> : null}
    {!failure && !request.source && mode === 'document' && review.lines?.some(line =>
      line.kind === 'del' && line.oldLine !== undefined && (line.oldLine < fromLine || line.oldLine > toLine)
    ) ? <p role="status" className="code-editor-diff-warning">{t("完整脚本会改动选区以外的行。如果回复只有片段，请改选「仅替换所选代码」。")}</p> : null}
    {failure ? <p className="field-error" role="alert">{failure}</p> : null}
    {!failure && !review.changed ? <p role="status">{t("AI 回复与原脚本相同，没有可应用的修改")}</p> : null}
    {review.changed && review.lines ? <>
      <p className="code-editor-diff-meta">{tf("新增 {0} 行，删除 {1} 行", review.added!, review.deleted!)}</p>
      <DiffLines key={mode} lines={review.lines} {...(blockCount > 1 ? {
        decision: { omitted, update: setOmitted },
      } : {})} />
    </> : null}
    <p className="hint">{target ? t("运行使用当前内核，脚本不会自动保存。") : t("确认差异后，修改将进入原脚本草稿；保存和运行仍由你操作。")}</p>
    <footer>
      <Button variant="ghost" size="sm" onClick={onClose}>{t("暂不应用")}</Button>
      {target && <Button size="sm" disabled={unavailable} onClick={() => onApply(mode, false, [], true)}>
        {target === 'all' ? t("应用并运行整个脚本") : target.fromLine === target.toLine
          ? tf("应用并运行 L{0}", target.fromLine) : tf("应用并运行 L{0}–{1}", target.fromLine, target.toLine)}
      </Button>}
      <Button variant={canRedraw && !omitted.length ? "secondary" : "primary"} size="sm" disabled={unavailable} onClick={() => { if (!unavailable) omitted.length ? onApply(mode, false, omitted) : onApply(mode) }}>{t("应用到原脚本")}</Button>
      {canRedraw && !omitted.length ? <Button variant="primary" size="sm" disabled={unavailable} onClick={() => onApply(mode, true)}>{t("应用并重绘")}</Button> : null}
    </footer>
  </dialog>, document.body)
}
