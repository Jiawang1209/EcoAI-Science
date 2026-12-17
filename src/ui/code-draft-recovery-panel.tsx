import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { recoverableDrafts, removeRecoveredDraft, type RecoveredDraft } from './code-draft-recovery.js'
import { DiffLines } from './code-editor-diff.js'
import { scriptEditDiff } from './code-editor-ai.js'
import { Button } from './primitives.js'
import { 关闭图标 } from './icons.js'
import { t } from './i18n/index.js'
import type { CodeDocument } from './state/code-editor.js'

export function scriptDraftName(name: string, language: string): string {
  const basename = name.split(/[\\/]/).at(-1)?.replace(/[\x00-\x1F<>:"|?*]/g, '_').trim()
  if (basename && basename !== '.' && basename !== '..') return basename
  return language === 'R' ? 'analysis.R' : language === 'python' ? 'analysis.py' : 'script.txt'
}

export function recoveredDraftName(draft: RecoveredDraft): string {
  const name = scriptDraftName(draft.name, draft.language)
  const dot = name.lastIndexOf('.')
  return dot > 0 ? name.slice(0, dot) + '-recovered' + name.slice(dot) : name + '-recovered'
}

function downloadDraft(text: string, name: string) {
  const link = document.createElement('a')
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

function RecoveryComparison({ before, draft, close }: { before: string; draft: RecoveredDraft; close: () => void }) {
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
  const review = useMemo(() => {
    try { return { lines: scriptEditDiff(before, draft.text) } }
    catch (error) { return { error: error instanceof Error ? error.message : String(error) } }
  }, [before, draft.text])
  return createPortal(<dialog ref={dialog} className="code-editor-diff" aria-label={t("对比恢复副本")}
    onCancel={event => { event.preventDefault(); close() }}
    onClick={event => { if (event.target === event.currentTarget) close() }}>
    <header>
      <strong>{t("对比恢复副本")}</strong>
      <Button variant="ghost" size="icon" aria-label={t("收起差异预览")} onClick={close}><关闭图标 /></Button>
    </header>
    <p className="code-editor-diff-meta">{t("当前脚本 → 恢复副本")}</p>
    {review.lines ? <DiffLines lines={review.lines} /> : <p className="field-error" role="alert">{review.error}</p>}
  </dialog>, document.body)
}

export function CodeDraftRecoveryPanel({ doc, onRestore }: { doc: CodeDocument; onRestore: (draft: RecoveredDraft) => void }) {
  const [drafts, setDrafts] = useState<RecoveredDraft[]>()
  const [error, setError] = useState<string>()
  const [removing, setRemoving] = useState<string>()
  const [comparison, setComparison] = useState<{ before: string; draft: RecoveredDraft }>()
  useEffect(() => {
    let active = true
    recoverableDrafts(doc.scope.key).then(
      rows => { if (active) setDrafts(rows) },
      () => { if (active) setError(t("无法读取本机恢复副本")) },
    )
    return () => { active = false }
  }, [doc.scope.key])
  const remove = async (key: string) => {
    setRemoving(key)
    setError(undefined)
    try {
      await removeRecoveredDraft(key)
      setDrafts(rows => rows?.filter(row => row.key !== key))
    } catch {
      setError(t("无法移除本机恢复副本"))
    } finally {
      setRemoving(undefined)
    }
  }
  return <section className="code-draft-recovery" aria-label={t("草稿版本")}>
    <div className="code-draft-recovery-actions">
      <Button size="sm" variant="ghost" onClick={() => downloadDraft(doc.text, scriptDraftName(doc.path ?? doc.draftPath ?? '', doc.language))}>
        {t("导出当前草稿")}
      </Button>
      <span>{t("本机恢复副本 · 保留 7 天")}</span>
    </div>
    {error ? <p role="alert" className="field-error">{error}</p> : null}
    {!drafts && !error ? <p role="status">{t("正在读取本机恢复副本")}</p> : null}
    {drafts?.length === 0 ? <p role="status">{t("当前会话没有可恢复的副本")}</p> : null}
    {drafts?.length ? <ul className="code-draft-recovery-list">
      {drafts.map(draft => <li key={draft.key}>
        <div className="code-draft-recovery-actions">
          <strong>{scriptDraftName(draft.name, draft.language)}</strong>
          <span>{new Date(draft.at).toLocaleString()}</span>
        </div>
        <div className="code-draft-recovery-actions">
          <Button size="sm" variant="ghost" disabled={draft.text === doc.text} onClick={() => setComparison({ before: doc.text, draft })}>{t("对比恢复副本")}</Button>
          <Button size="sm" onClick={() => onRestore(draft)}>{t("恢复为新草稿")}</Button>
          <Button size="sm" variant="ghost" onClick={() => downloadDraft(draft.text, recoveredDraftName(draft))}>{t("导出恢复副本")}</Button>
          <Button size="sm" variant="ghost" disabled={Boolean(removing)} onClick={() => void remove(draft.key)}>{t("移除恢复副本")}</Button>
        </div>
      </li>)}
    </ul> : null}
    {comparison ? <RecoveryComparison {...comparison} close={() => setComparison(undefined)} /> : null}
  </section>
}
