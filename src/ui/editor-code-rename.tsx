import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { CodeRenameChange, CodeRenameInput, CodeRenameResult } from '../protocol/code-rename.js'
import type { CodeDocument } from './state/code-editor.js'
import { scriptEditDiff, type ScriptDiffLine } from './code-editor-ai.js'
import { DiffLines } from './code-editor-diff.js'
import { Button } from './primitives.js'
import { t, tf } from './i18n/index.js'

export type PreviewEditorRename = (request: CodeRenameInput) => Promise<CodeRenameResult>
type Review = { source: CodeDocument; files: Array<{ change: CodeRenameChange; lines: ScriptDiffLine[] }> }

function RenameReview({ review, close, apply }: {
  review: Review
  close: () => void
  apply: () => Promise<void>
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    const opener = document.activeElement
    const node = dialog.current!
    node.showModal()
    return () => {
      node.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [])
  const applyDrafts = async () => {
    setError('')
    setBusy(true)
    try { await apply() }
    catch (failure) { setError(failure instanceof Error ? failure.message : String(failure)) }
    finally { setBusy(false) }
  }
  return createPortal(<dialog ref={dialog} className="code-editor-diff" aria-label={t('工作区改名差异')}
    onCancel={event => { event.preventDefault(); if (!busy) close() }}>
    <header><strong>{t('工作区改名差异')}</strong>
      <Button size="sm" variant="ghost" disabled={busy} onClick={close}>{t('取消')}</Button>
    </header>
    {review.files.map(({ change, lines }, index) => <details key={change.path} open={index === 0}>
      <summary>{change.path.split('/').at(-1)}</summary>
      <p className="code-editor-diff-meta">{change.path}</p>
      <DiffLines lines={lines} />
    </details>)}
    {error ? <p className="field-error" role="alert">{error}</p> : null}
    <footer>
      <span className="hint">{t('草稿需逐个保存才会写入文件')}</span>
      <Button size="sm" variant="primary" disabled={busy} onClick={() => void applyDrafts()}>{t('将改名应用到草稿')}</Button>
    </footer>
  </dialog>, document.body)
}

export function EditorCodeRename({ doc, cursor, preview, apply, open }: {
  doc: CodeDocument
  cursor: () => { line: number; column: number }
  preview: PreviewEditorRename
  apply: (source: CodeDocument, changes: readonly CodeRenameChange[]) => Promise<void>
  open: (path: string) => Promise<unknown>
}) {
  const latest = useRef(doc)
  latest.current = doc
  const lifetime = useRef(0)
  useEffect(() => () => { lifetime.current++ }, [])
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState<readonly CodeRenameChange[]>()
  const [review, setReview] = useState<Review>()
  const ready = doc.path && doc.version && !doc.running && !doc.saving
  const inspect = async () => {
    if (!doc.scope.sessionId || !doc.path || !doc.version || busy || !ready) return
    const candidate = name.trim()
    if (!/^(?:\p{ID_Start}|_)\p{ID_Continue}*$/u.test(candidate)) {
      setError(t('请输入有效的 Python 标识符'))
      return
    }
    const id = ++lifetime.current
    setBusy(true)
    setError('')
    setDone(undefined)
    try {
      const { changes } = await preview({
        sessionId: doc.scope.sessionId, path: doc.path, version: doc.version, text: doc.text, name: candidate, ...cursor(),
      })
      if (lifetime.current !== id) return
      const current = latest.current
      if (current.text !== doc.text || current.path !== doc.path || current.version !== doc.version) {
        throw new Error(t('相关脚本或草稿已变化，请重新预览改名'))
      }
      if (!changes.length) throw new Error(t('没有相关代码需要改动'))
      const files = changes.map(change => ({ change, lines: scriptEditDiff(change.before, change.after) }))
      setReview({ source: doc, files })
    } catch (failure) {
      if (lifetime.current === id) setError(failure instanceof Error ? failure.message : String(failure))
    } finally { if (lifetime.current === id) setBusy(false) }
  }
  return <section className="editor-analysis-panel" aria-label={t('跨文件改名')}>
    <header>
      <input className="control" aria-label={t('符号的新名称')} placeholder={t('符号的新名称')} value={name}
        maxLength={128} onChange={event => { setName(event.target.value); setDone(undefined); setError('') }} />
      <Button size="sm" variant="ghost" disabled={!ready || !name.trim() || busy}
        onClick={() => void inspect()}>{t('预览改名差异')}</Button>
    </header>
    {!doc.path ? <p className="hint">{t('保存过的 Python 脚本可以检查跨文件改名')}</p> : null}
    {error ? <p className="field-error" role="alert">{error}</p> : null}
    {done ? <>
      <p role="status">{tf('改名已应用到 {0} 份草稿', done.length)}</p>
      {done.filter(change => change.path !== doc.path).map(change =>
        <Button key={change.path} size="sm" variant="ghost" data-tooltip={change.path} onClick={() =>
          void open(change.path).catch(failure => setError(failure instanceof Error ? failure.message : String(failure)))
        }>{tf('查看草稿 {0}', change.path.split('/').at(-1) ?? change.path)}</Button>)}
    </> : null}
    {review ? <RenameReview review={review} close={() => setReview(undefined)} apply={async () => {
      const changes = review.files.map(({ change }) => change)
      await apply(review.source, changes)
      setDone(changes)
      setReview(undefined)
    }} /> : null}
  </section>
}
