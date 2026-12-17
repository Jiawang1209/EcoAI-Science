import { useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react'
import { createPortal } from 'react-dom'
import type { CodeDocument, CodeEditorStore } from './state/code-editor.js'
import { scriptEditDiff } from './code-editor-ai.js'
import { DiffLines } from './code-editor-diff.js'
import { Button } from './primitives.js'
import { t } from './i18n/index.js'

type DiskVersion = Awaited<ReturnType<CodeEditorStore['readDisk']>>
type Comparison = { draft: CodeDocument; disk: DiskVersion }

function DiskComparison({ comparison, adopt, close, focusEditor }: {
  comparison: Comparison
  adopt: () => Promise<void>
  close: () => void
  focusEditor: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const adopted = useRef(false)
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const opener = document.activeElement
    const modal = dialog.current!
    modal.showModal()
    return () => {
      modal.close()
      if (adopted.current) focusEditor()
      else if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [])
  const { draft, disk } = comparison
  const equal = draft.text === disk.text
  const review = useMemo(() => {
    if (equal) return {}
    try { return { lines: scriptEditDiff(draft.text, disk.text) } }
    catch (error) { return { error: error instanceof Error ? error.message : String(error) } }
  }, [draft.text, disk.text, equal])
  const useDisk = async () => {
    setProblem('')
    setBusy(true)
    try { await adopt(); adopted.current = true; close() }
    catch (error) { setProblem(error instanceof Error ? error.message : String(error)) }
    finally { setBusy(false) }
  }

  return createPortal(<dialog ref={dialog} className="code-editor-diff" aria-label={t('磁盘版本差异')}
    onCancel={event => { event.preventDefault(); if (!busy) close() }}>
    <header>
      <strong>{t('磁盘版本差异')}</strong>
      <Button size="sm" variant="ghost" disabled={busy} onClick={close}>{t('取消')}</Button>
    </header>
    <p className="code-editor-diff-meta">{t('当前草稿 → 磁盘文件')}</p>
    {equal ? <p>{t('草稿和磁盘文本一致')}</p> : null}
    {review.lines ? <DiffLines lines={review.lines} /> : null}
    {problem || review.error ? <p role="alert" className="field-error">{problem || review.error}</p> : null}
    <footer>
      <Button size="sm" variant="primary" disabled={busy || !!review.error || (equal && draft.version === disk.version)}
        onClick={() => void useDisk()}>{t('采用磁盘版本')}</Button>
    </footer>
  </dialog>, document.body)
}

export function EditorDiskVersion({ doc, read, adopt, focusEditor, compareRef }: {
  doc: CodeDocument
  read: () => Promise<DiskVersion>
  adopt: (comparison: Comparison) => Promise<void>
  compareRef?: Ref<() => void>
  focusEditor: () => void
}) {
  const current = useRef(doc)
  current.current = doc
  const port = useRef(read)
  port.current = read
  const [notice, setNotice] = useState<{ version: string | null; status: 'changed' | 'unavailable' }>()
  const [comparison, setComparison] = useState<Comparison>()
  const [problem, setProblem] = useState('')
  const [reading, setReading] = useState(false)
  useEffect(() => {
    if (!doc.path || doc.scope.owner.connectionId) return
    let live = true
    let sequence = 0
    const check = async () => {
      const request = ++sequence
      try {
        const disk = await port.current()
        if (live && request === sequence) setNotice(disk.version !== doc.version ? { version: doc.version, status: 'changed' } : undefined)
      } catch {
        if (live && request === sequence) setNotice({ version: doc.version, status: 'unavailable' })
      }
    }
    const onFocus = () => void check()
    const onVisible = () => { if (document.visibilityState === 'visible') onFocus() }
    onFocus()
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      live = false
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [doc.id, doc.path, doc.version, doc.scope.owner.connectionId])

  const compare = async () => {
    setReading(true)
    setProblem('')
    const draft = doc
    try {
      const disk = await read()
      const latest = current.current
      if (latest.text !== draft.text || latest.version !== draft.version || latest.path !== draft.path) {
        throw new Error(t('草稿或磁盘版本已变化，请重新对比'))
      }
      setComparison({ draft, disk })
      setNotice(disk.version !== draft.version ? { version: draft.version, status: 'changed' } : undefined)
    } catch (error) { setProblem(error instanceof Error ? error.message : String(error)) }
    finally { setReading(false) }
  }
  useImperativeHandle(compareRef, () => () => { if (!reading && !doc.saving && !doc.running) void compare() })
  const status = notice?.version === doc.version ? notice?.status : undefined
  if (!status && doc.text === doc.savedText && !comparison && !problem) return null
  return <div className="code-editor-note">
    {status ? <span role="status">{status === 'changed' ? t('磁盘脚本已在外部修改') : t('无法读取磁盘脚本')}</span> : null}
    <Button variant="ghost" size="sm" disabled={reading || doc.saving || doc.running} onClick={() => void compare()}>
      {t('对比磁盘版本')}
    </Button>
    {problem ? <p role="alert" className="field-error">{problem}</p> : null}
    {comparison ? <DiskComparison comparison={comparison} adopt={() => adopt(comparison)} close={() => setComparison(undefined)} focusEditor={focusEditor} /> : null}
  </div>
}
