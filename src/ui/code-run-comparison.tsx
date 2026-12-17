import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from '@nanostores/react'
import type { Cell } from '../protocol/notebook-cells.js'
import type { CodeEditorStore, EditorExecution } from './state/code-editor.js'
import { scriptEditDiff } from './code-editor-ai.js'
import { DiffLines } from './code-editor-diff.js'
import { KernelPlotGallery } from './kernel-plot-gallery.js'
import { KernelPlotImage } from './kernel-plot-image.js'
import { collectKernelPlots, isKernelPlotOutput } from './kernel-plot-model.js'
import { KernelOutputRow } from './views.js'
import { Button } from './primitives.js'
import { 关闭图标 } from './icons.js'
import { t, tf } from './i18n/index.js'

export interface ScriptExecution {
  run: EditorExecution
  cell: Cell
}

export function executionsForScript(runs: readonly EditorExecution[], cells: readonly Cell[], documentId: string): ScriptExecution[] {
  const byId = new Map(cells.map(cell => [cell.id, cell]))
  const rows: ScriptExecution[] = []
  for (const run of runs) {
    if (run.documentId !== documentId) continue
    const cell = byId.get(run.cellId)
    if (!cell || cell.who !== 'you' || cell.status === 'running' || cell.orphan ||
      !cell.languageKnown || cell.language !== run.language) continue
    rows.push({ run, cell })
  }
  return rows
}

export function previousMatchingRun(rows: readonly ScriptExecution[], index: number): ScriptExecution | undefined {
  const current = rows[index]
  if (!current || current.cell.interrupted) return
  const range = current.run.selection
  return rows.slice(index + 1).find(candidate => {
    const previous = candidate.run
    return !candidate.cell.interrupted && previous.cellId !== current.run.cellId &&
      previous.documentId === current.run.documentId && previous.language === current.run.language &&
      (range ? previous.selection?.from === range.from && previous.selection?.line === range.line : !previous.selection)
  })
}

function executionStatus(cell: Cell) {
  if (cell.interrupted) return t("已中断")
  return cell.status === 'ok' ? t("执行完成") : t("执行失败")
}

function ExecutionOutput({ cell }: { cell: Cell }) {
  const plots = collectKernelPlots([cell])
  const text = cell.outputs.filter(output => !isKernelPlotOutput(output))
  return <>
    {text.map(output => <KernelOutputRow key={output.id} item={output} />)}
    {plots.length > 1 ? <KernelPlotGallery cells={[cell]} /> : plots[0] ? (
      <KernelPlotImage mediaType={plots[0].mediaType} data={plots[0].data} imageId={plots[0].id} />
    ) : null}
    {!text.length && !plots.length ? <p className="hint">{t("这次执行没有输出")}</p> : null}
  </>
}

function RunComparison({ before, after, close }: { before: ScriptExecution; after: ScriptExecution; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
    const modal = dialog.current
    modal?.showModal()
    return () => {
      modal?.close()
      if (opener?.isConnected) opener.focus()
    }
  }, [])
  const equal = before.cell.code === after.cell.code
  const review = useMemo(() => {
    if (equal) return {}
    try { return { lines: scriptEditDiff(before.cell.code, after.cell.code) } }
    catch (error) { return { error: error instanceof Error ? error.message : String(error) } }
  }, [equal, before.cell.code, after.cell.code])
  return createPortal(<dialog ref={dialog} className="code-editor-diff script-run-dialog" aria-label={t("运行结果对比")}
    onCancel={event => { event.preventDefault(); close() }}
    onClick={event => { if (event.target === event.currentTarget) close() }}>
    <header>
      <strong>{t("运行结果对比")}</strong>
      <Button variant="ghost" size="icon" aria-label={t("收起差异预览")} onClick={close}><关闭图标 /></Button>
    </header>
    {equal ? <p className="code-editor-diff-meta">{t("执行代码相同")}</p> : null}
    {review.lines ? <DiffLines lines={review.lines} /> : null}
    {review.error ? <p className="field-error" role="alert">{review.error}</p> : null}
    <div className="script-run-comparison">
      {[before, after].map(({ run, cell }, index) => {
        const label = index === 0 ? t("此前执行") : t("所选执行")
        return <section key={cell.id} aria-label={label}>
          <strong>{label} #{cell.n} · {run.language === 'python' ? 'Python' : 'R'}</strong>
          <p className="code-editor-diff-meta">
            {executionStatus(cell)} · {new Date(run.at).toLocaleString()} · {run.elapsedMs} ms
            {run.selection ? ` · L${run.selection.line}` : ''}
          </p>
          <ExecutionOutput cell={cell} />
        </section>
      })}
    </div>
  </dialog>, document.body)
}

export function ScriptExecutionHistory({ store, documentId, cells }: {
  store: CodeEditorStore
  documentId: string
  cells: readonly Cell[]
}) {
  const runs = useStore(store.$executions)
  const rows = useMemo(() => executionsForScript(runs, cells, documentId), [runs, cells, documentId])
  const [open, setOpen] = useState(false)
  const [compare, setCompare] = useState<{ before: string; after: string }>()
  const before = compare && rows.find(row => row.run.cellId === compare.before)
  const after = compare && rows.find(row => row.run.cellId === compare.after)
  if (!rows.length) return null
  return <div className="script-execution-history">
    <Button size="sm" variant="ghost" aria-expanded={open} onClick={() => setOpen(value => !value)}>{t("执行记录")}</Button>
    {open ? <>
      <p className="hint">{t("仅显示此窗口运行过的脚本")}</p>
      <ul className="script-execution-list">
        {rows.map(({ run, cell }, index) => {
          const previous = previousMatchingRun(rows, index)
          return <li key={cell.id}>
            <span>{tf("执行 {0} · {1}", cell.n, executionStatus(cell))}{run.selection ? ` · L${run.selection.line}` : ''}</span>
            {previous ? <Button size="sm" variant="ghost"
              onClick={() => setCompare({ before: previous.run.cellId, after: run.cellId })}>{t("对比上次结果")}</Button> : null}
          </li>
        })}
      </ul>
    </> : null}
    {before && after ? <RunComparison before={before} after={after} close={() => setCompare(undefined)} /> : null}
  </div>
}
