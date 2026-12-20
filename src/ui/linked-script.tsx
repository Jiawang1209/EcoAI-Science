import { useState } from 'react'
import { useStore } from '@nanostores/react'
import type { CodeEditorStore, EditorScope } from './state/code-editor.js'
import { pendingScriptEdits } from './code-editor-ai.js'
import { $drafts } from './state/view.js'
import { Button } from './primitives.js'
import { t, tf } from './i18n/index.js'

/** Entering an editor is the intent signal; no extra association click is required. */
export function followEditorScript(store: CodeEditorStore, scopeKey: string) {
  const doc = store.current(scopeKey)
  if (!doc || doc.scope.kind !== 'native' || !doc.scope.sessionId) return
  store.linkScript(doc.id, doc.path ?? (doc.language === 'R' ? 'analysis.R' : doc.language === 'python' ? 'analysis.py' : 'script.txt'))
}

/** A late file read must not undo an explicit end of script mode. */
export async function openEditorFile(store: CodeEditorStore, scope: EditorScope, path: string, isCurrent: () => boolean): Promise<boolean> {
  const previousLink = store.$linkedScripts.get()[scope.key]
  const id = await store.openFile(scope, path)
  if (!isCurrent() || store.current(scope.key)?.id !== id || store.$linkedScripts.get()[scope.key] !== previousLink) return false
  followEditorScript(store, scope.key)
  return true
}

/** Association survives closing the editor; entering another script editor replaces its target. */
export function LinkedScript({ store, scopeKey, onOpen, onEnd, placement = 'editor' }: { store: CodeEditorStore; scopeKey: string; onOpen: () => void; onEnd?: (() => void) | undefined; placement?: 'editor' | 'header' | undefined }) {
  const active = useStore(store.$active)
  const links = useStore(store.$linkedScripts)
  const docs = useStore(store.$documents)
  const requests = useStore(store.$editRequests)
  const drafts = useStore($drafts)
  const [error, setError] = useState<string>()
  const link = links[scopeKey]
  if (!link) return null
  const doc = docs[link.documentId]
  const draft = doc?.scope.sessionId ? drafts[doc.scope.sessionId] ?? '' : ''
  const matches = pendingScriptEdits(requests, scopeKey, draft)
  const pending = matches.length === 1 ? matches[0] : undefined
  const compact = placement === 'editor' && active[scopeKey] === link.documentId && !pending
  const label = pending?.label ?? doc?.path ?? (doc?.draftPath?.trim() || link.label)
  return <div className={`linked-script linked-script--${placement}`} aria-label={t("会话关联脚本")} aria-description={t("发送时附上最新草稿 · 修改先审阅")}>
    {placement === 'editor' ? <span>{t("正在修改")}</span> : null}
    <Button className="linked-script-file" variant="ghost" size="inline" aria-label={tf("打开关联脚本：{0}", label)} data-tooltip={tf("打开关联脚本：{0}", label)} onClick={() => {
      try {
        if (pending) {
          if (docs[pending.documentId]?.scope.key !== scopeKey) throw new Error(t("关联的脚本草稿不存在，请重新关联"))
          store.activateDocument(scopeKey, pending.documentId)
          store.requestLocation(pending.documentId, pending.selection.fromLine ?? 1)
        } else store.openLinkedScript(scopeKey)
        setError(undefined)
        onOpen()
      }
      catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)) }
    }}>{compact && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7L12 5m2 6a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7L12 19"/>
    </svg>}<span className={compact ? "sr-only" : undefined}>{label.split(/[\\/]/).pop() || t("未保存脚本")}{pending ? ' · L' + (pending.selection.fromLine ?? 1) : ''}</span></Button>
    {placement === 'editor' ? <Button variant="ghost" size="inline" onClick={() => { store.unlinkScript(scopeKey); setError(undefined); onEnd?.() }}>{t("结束脚本联动")}</Button> : null}
    {error ? <p className="field-error" role="alert">{error}</p> : null}
  </div>
}
