import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from '@nanostores/react'
import type { Cell } from '../protocol/notebook-cells.js'
import { t, tf } from './i18n/index.js'
import { 关闭图标 } from './icons.js'
import { Button } from './primitives.js'
import { downloadResearchArchive, type ArchiveAttachment } from './research-archive-writer.js'
import { matchingArchiveExecutions, packScriptArchive } from './script-research-archive.js'
import type { LoadExecutionEnvironment } from './execution-reproduction-pack.js'
import type { CodeDocument, CodeEditorStore } from './state/code-editor.js'

export function ScriptResearchArchiveActions({ onVerify, doc, store, cells, loadEnvironment }: {
  doc: CodeDocument
  store: CodeEditorStore
  cells: readonly Cell[]
  loadEnvironment: LoadExecutionEnvironment
  onVerify?: ((path: string) => void) | undefined
}) {
  const [open, setOpen] = useState(false)
  const [packing, setPacking] = useState(false)
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState<string>()
  const [success, setSuccess] = useState(false)
  const request = useRef<AbortController | null>(null)
  const runs = useStore(store.$executions)
  const runCount = useMemo(() => matchingArchiveExecutions(doc, runs, cells).length, [doc, runs, cells])
  useEffect(() => () => request.current?.abort(), [])

  const finish = async (inputs?: readonly ArchiveAttachment[]) => {
    if (request.current && !request.current.signal.aborted) return
    const controller = new AbortController()
    request.current = controller
    setPacking(true)
    setError(undefined)
    setSuccess(false)
    try {
      const bytes = await packScriptArchive(doc, runs, cells, inputs ? { inputs, loadEnvironment } : undefined, controller.signal)
      if (controller.signal.aborted || store.current(doc.scope.key)?.id !== doc.id) return
      if (store.current(doc.scope.key)?.text !== doc.text) throw new Error(t('草稿已变更，请重新导出'))
      downloadResearchArchive(bytes, (inputs ? 'ecoai-project-' : 'ecoai-script-') + Date.now() + '.zip')
      setSuccess(true)
    } catch (issue) {
      if (!controller.signal.aborted) setError(issue instanceof Error ? issue.message : String(issue))
    } finally {
      if (request.current === controller) {
        request.current = null
        if (!controller.signal.aborted) setPacking(false)
      }
    }
  }

  const close = () => {
    request.current?.abort()
    request.current = null
    setOpen(false)
    setPacking(false)
    setError(undefined)
  }
  const unavailable = packing || checking || doc.running || !doc.text.trim()
  const saved = !!doc.path && doc.savedText === doc.text
  const prepare = async () => {
    if (!onVerify || !saved || !doc.path || unavailable || doc.saving || doc.scope.owner.connectionId) return
    const controller = new AbortController()
    request.current = controller
    setChecking(true)
    setError(undefined)
    setSuccess(false)
    try {
      const disk = await store.readDisk(doc.id)
      if (controller.signal.aborted) return
      const live = store.current(doc.scope.key)
      if (!live || live.id !== doc.id || live.path !== doc.path || live.text !== doc.text ||
          live.savedText !== doc.text || live.version !== doc.version || live.saving || live.running ||
          disk.path !== doc.path || disk.version !== doc.version || disk.text !== doc.text) {
        setError(t('磁盘文件有变化或无法访问'))
        return
      }
      onVerify(disk.workspaceRelativePath ?? doc.path)
    } catch {
      if (!controller.signal.aborted) setError(t('磁盘文件有变化或无法访问'))
    } finally {
      if (request.current === controller) {
        request.current = null
        if (!controller.signal.aborted) setChecking(false)
      }
    }
  }
  return <div className="script-archive-actions">
    <Button size="sm" variant="ghost" disabled={unavailable} onClick={() => void finish()}>{t('导出脚本与图形 ZIP')}</Button>
    {!doc.scope.owner.connectionId ? <Button size="sm" variant="ghost" disabled={unavailable}
      onClick={() => { setError(undefined); setSuccess(false); setOpen(true) }}>{t('导出科研项目')}</Button> : null}
    {onVerify && !doc.scope.owner.connectionId ? <Button size="sm" variant="ghost" disabled={unavailable || doc.saving || !saved}
      data-tooltip={!saved ? t('独立验证需先保存到本地项目') : undefined}
      onClick={() => void prepare()}>{t('准备独立验证')}</Button> : null}
    {open ? <ScriptArchiveDialog count={runCount} packing={packing} error={error} success={success}
      onPack={inputs => void finish(inputs)} onClose={close} /> : <>
      {error ? <p className="field-error" role="alert">{error}</p> : null}
      {success ? <p className="hint" role="status">{t('已生成脚本归档')}</p> : null}
    </>}
  </div>
}

function ScriptArchiveDialog({ count, packing, error, success, onPack, onClose }: {
  count: number
  packing: boolean
  error?: string | undefined
  success: boolean
  onPack: (inputs: readonly ArchiveAttachment[]) => void
  onClose: () => void
}) {
  const modal = useRef<HTMLDialogElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const title = useId()
  const [inputs, setInputs] = useState<ArchiveAttachment[]>([])
  const [inputError, setInputError] = useState<string>()
  useEffect(() => {
    const node = modal.current
    const focus = document.activeElement
    node?.showModal()
    return () => {
      node?.close()
      if (focus instanceof HTMLElement) focus.focus()
    }
  }, [])
  return createPortal(<dialog ref={modal} className="execution-reproduction-dialog" aria-labelledby={title}
    onCancel={event => { event.preventDefault(); onClose() }}>
    <header>
      <h2 id={title}>{t('导出科研项目')}</h2>
      <Button size="icon" variant="ghost" aria-label={t('关闭科研项目导出')} onClick={onClose}><关闭图标 /></Button>
    </header>
    <p>{tf('当前脚本有 {0} 条匹配的执行记录', count)}</p>
    <p className="hint">{t('附件以导出时的副本入包，可按脚本使用的相对路径存放。')}</p>
    <div className="project-research-actions">
      <Button size="sm" disabled={packing} onClick={() => picker.current?.click()}>{t('选择项目附件')}</Button>
      <input ref={picker} className="control" hidden type="file" multiple disabled={packing} aria-label={t('选择项目附件')}
        onChange={event => {
          const next = Array.from(event.currentTarget.files ?? [], file => ({ path: file.name, file }))
          event.currentTarget.value = ''
          if (inputs.length + next.length > 100) {
            setInputError(t('复现包最多包含 100 个所选输入'))
            return
          }
          setInputError(undefined)
          setInputs(current => [...current, ...next])
        }} />
    </div>
    {inputs.length ? <ul className="script-archive-inputs">{inputs.map((input, index) => <li key={index}>
      <span title={input.file.name}>{input.file.name}</span>
      <label>{t('包内相对路径')}
        <input className="control" maxLength={512} value={input.path} disabled={packing}
          onChange={event => {
            const path = event.currentTarget.value
            setInputs(current => current.map((entry, i) => i === index ? { ...entry, path } : entry))
          }} />
      </label>
      <Button size="sm" variant="ghost" disabled={packing} onClick={() => {
        setInputs(current => current.filter((_, i) => i !== index))
        setInputError(undefined)
      }}>{t('移出项目包')}</Button>
    </li>)}</ul> : null}
    {inputError || error ? <p className="field-error" role="alert">{inputError ?? error}</p> : null}
    {success ? <p role="status">{t('已生成科研项目包')}</p> : null}
    <footer><Button variant="primary" disabled={packing} onClick={() => onPack(inputs)}>
      {packing ? t('正在整理执行记录…') : t('生成项目包')}
    </Button></footer>
  </dialog>, document.body)
}
