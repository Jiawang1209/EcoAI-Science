import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from '@nanostores/react'
import type { Cell } from '../protocol/notebook-cells.js'
import type { CodeDocument, CodeEditorStore } from './state/code-editor.js'
import { createExperiment, experimentDelta, experimentRecords, ExperimentCapacityError, metricValue,
  type ExperimentFields, type ExperimentRecord } from './code-experiment-records.js'
import { executionsForScript } from './script-execution-history.js'
import { KernelPlotGallery } from './kernel-plot-gallery.js'
import { Button } from './primitives.js'
import { msgid, t, tf } from './i18n/index.js'

const labels = {
  title: msgid('实验名称'), parameters: msgid('参数与随机种子'), dataset: msgid('数据版本'),
  split: msgid('评估划分'), metric: msgid('指标与单位'), value: msgid('指标值'),
}
const blank: ExperimentFields = { title: '', parameters: '', dataset: '', split: '', metric: '', value: '' }
const statuses = { ok: msgid('执行完成'), error: msgid('执行失败'), interrupted: msgid('已中断') } as const

function RecordDetails({ record, comparison, cells, busy, restore, remove }: {
  record: ExperimentRecord
  comparison?: ExperimentRecord | undefined
  cells: readonly Cell[]
  busy: boolean
  restore: () => void
  remove: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [removing, setRemoving] = useState(false)
  const { run } = record
  const delta = comparison ? experimentDelta(comparison, record) : undefined
  const cell = expanded && run ? cells.find(cell => cell.id === run.id && cell.language === record.language) : undefined
  return <details onToggle={event => {
    setExpanded(event.currentTarget.open)
    if (!event.currentTarget.open) setRemoving(false)
  }}>
    <summary>
      {record.title}{record.metric && ' · ' + record.metric}{record.value && ' · ' + record.value}
      {comparison ? <> · <span>{delta === undefined ? t('缺少共同评价口径') : tf('最新版本减此版本 {0}', delta)}</span></> : null}
    </summary>
    <p className="code-editor-diff-meta"><time dateTime={new Date(record.at).toISOString()}>{new Date(record.at).toLocaleString()}</time></p>
    {expanded ? <>
      <dl className="code-experiment-fields">
        {(['parameters', 'dataset', 'split'] as const).map(key => record[key] ?
          <div key={key}><dt>{t(labels[key])}</dt><dd>{record[key]}</dd></div> : null)}
      </dl>
      {record.path ? <p className="code-editor-diff-meta">{record.path}</p> : null}
      {run ? <p className="code-editor-diff-meta">
        {t(statuses[run.status])}{run.line ? ' · L' + run.line : ''} · {new Date(run.at).toLocaleString()}
      </p> : null}
      <pre className="code-experiment-preview">{(run?.code ?? record.text).slice(0, 4000)}</pre>
      {run?.summary ? <pre className="code-experiment-preview" aria-label={t('实验输出摘要')}>{run.summary}</pre> : null}
      {cell ? <KernelPlotGallery cells={[cell]} /> : null}
      <div className="code-experiment-actions">
        <Button size="sm" variant="ghost" disabled={busy} onClick={restore}>{t('从实验新建草稿')}</Button>
        {removing ? <>
          <Button size="sm" variant="ghost" disabled={busy} onClick={remove}>{t('确认移除此记录')}</Button>
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => setRemoving(false)}>{t('取消')}</Button>
        </> : <Button size="sm" variant="ghost" disabled={busy} onClick={() => setRemoving(true)}>{t('移除实验版本')}</Button>}
      </div>
    </> : null}
  </details>
}

function ExperimentDialog({ doc, cells, store, close }: {
  doc: CodeDocument
  cells: readonly Cell[]
  store: CodeEditorStore
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const busyRef = useRef(false)
  const [records, setRecords] = useState<ExperimentRecord[]>()
  const [adding, setAdding] = useState(false)
  const [fields, setFields] = useState(blank)
  const [source, setSource] = useState('')
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const runs = executionsForScript(useStore(store.$executions), cells, doc.id)
  const execution = runs.find(({ run }) => run.cellId === source)
  const validSource = source ? !!execution : !!doc.text.trim()
  const validValue = !fields.value.trim() || metricValue(fields.value) !== undefined

  useEffect(() => {
    const opener = document.activeElement
    const node = dialog.current!
    node.showModal()
    return () => {
      node.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [])
  useEffect(() => {
    let live = true
    void experimentRecords(doc.scope.key).then(rows => {
      if (live) {
        setRecords(rows)
        setAdding(rows.length === 0)
      }
    }, () => {
      if (live) setProblem(t('无法读取本机实验记录'))
    })
    return () => { live = false }
  }, [doc.scope.key])

  const write = async (change: { add: ExperimentRecord } | { remove: string }) => {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    setProblem('')
    try {
      setRecords(await experimentRecords(doc.scope.key, change))
      if ('add' in change) {
        setAdding(false)
        setSource('')
        setFields(current => ({ ...current, title: '', value: '' }))
      }
    } catch (error) {
      setProblem(error instanceof ExperimentCapacityError ? t('实验记录已达本会话容量上限，请先移除旧记录') : t('无法写入本机实验记录'))
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }
  const mark = () => {
    if (!fields.title.trim() || !validSource || !validValue) return
    try { void write({ add: createExperiment(doc, fields, execution) }) }
    catch { setProblem(t('无法记录当前草稿或执行')) }
  }

  return createPortal(<dialog ref={dialog} className="code-editor-diff code-experiment-dialog" aria-label={t('实验版本')}
    onCancel={event => { event.preventDefault(); if (!busyRef.current) close() }}>
    <header>
      <strong>{t('实验版本')}</strong>
      <Button size="sm" variant="ghost" disabled={busy} onClick={close}>{t('关闭实验记录')}</Button>
    </header>
    <p className="code-editor-diff-meta">{t('本机保存脚本与输出摘要 · 每个会话最多 15 条，共 4 MiB')}</p>
    {records && !adding ? <Button size="sm" variant="ghost" disabled={busy} onClick={() => setAdding(true)}>{t('新增实验记录')}</Button> : null}
    {records && adding ? <form onSubmit={event => { event.preventDefault(); mark() }}>
      <label className="code-experiment-source">{t('实验来源')}
        <select className="control" value={source} onChange={event => setSource(event.target.value)}>
          <option value="">{t('当前草稿快照')}</option>
          {runs.map(({ run, cell }) => <option value={run.cellId} key={run.cellId}>
            {tf('执行 {0}', cell.n)} · {new Date(run.at).toLocaleTimeString()} · {run.selection ? 'L' + run.selection.line + ' · ' : ''}{cell.code.slice(0, 60)}
          </option>)}
        </select>
      </label>
      <div className="code-experiment-form">
        {(Object.keys(labels) as (keyof ExperimentFields)[]).map(key => <label key={key}>{t(labels[key])}
          <input className="control" maxLength={300} inputMode={key === 'value' ? 'decimal' : undefined}
            value={fields[key]} onChange={event => setFields({ ...fields, [key]: event.target.value })} />
        </label>)}
      </div>
      {!validValue ? <p className="field-error">{t('请输入有限的十进制指标值')}</p> : null}
      <Button type="submit" variant="primary" size="sm" disabled={busy || !fields.title.trim() || !validSource || !validValue}>{t('标记实验')}</Button>
    </form> : null}
    {problem ? <p role="alert" className="field-error">{problem}</p> : null}
    {records?.map((record, index) => <RecordDetails key={record.id} record={record} cells={cells} busy={busy}
      comparison={index > 0 ? records[0] : undefined}
      restore={() => {
        store.openSource(doc.scope, crypto.randomUUID(), record.text, record.language)
        close()
      }}
      remove={() => void write({ remove: record.id })} />)}
  </dialog>, document.body)
}

export function EditorExperimentRecords({ doc, cells, store }: { doc: CodeDocument; cells: readonly Cell[]; store: CodeEditorStore }) {
  const [open, setOpen] = useState(false)
  return <>
    <Button size="sm" variant="ghost" aria-haspopup="dialog" onClick={() => setOpen(true)}>{t('实验版本')}</Button>
    {open ? <ExperimentDialog doc={doc} cells={cells} store={store} close={() => setOpen(false)} /> : null}
  </>
}
