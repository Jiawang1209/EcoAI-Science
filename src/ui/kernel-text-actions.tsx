import { useStore } from '@nanostores/react'
import { useContext, useMemo, useRef, useState } from 'react'
import type { Cell } from '../protocol/notebook-cells.js'
import { stripAnsi } from './ansi.js'
import { archiveTableExtension } from './execution-reproduction-pack.js'
import { $lang, t } from './i18n/index.js'
import { KernelResultReferenceContext } from './kernel-result-reference.js'
import { Button } from './primitives.js'
import { SessionMenu } from './session-menu-items.js'

type OutputItem = Cell['outputs'][number]

export function kernelOutputText(item: OutputItem) {
  const output = item.output
  if (output.kind === 'error') return
  const raw = output.kind === 'stream'
    ? output.stream === 'stdout' ? output.text : undefined
    : !output.tooLarge && ['text/plain', 'text/csv', 'text/tab-separated-values'].includes(output.mediaType) ? output.data : undefined
  if (!raw) return
  const text = stripAnsi(raw)
  if (text.trim()) return text
}

function exportText(item: OutputItem, text: string) {
  const result = item.output
  const delimiter = result.kind === 'display' || result.kind === 'result'
    ? result.mediaType === 'text/csv' ? ',' : result.mediaType === 'text/tab-separated-values' ? '\t' : undefined
    : undefined
  const extension = !('truncated' in result && result.truncated)
    ? archiveTableExtension(text, delimiter) ?? 'txt' : 'txt'
  const id = item.id.replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 80) || 'text'
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  const download = document.createElement('a')
  download.href = url
  download.download = 'ecoai-output-' + id + '.' + extension
  try { download.click() } finally { setTimeout(() => URL.revokeObjectURL(url), 10_000) }
}

export function KernelTextActions({ item }: { item: OutputItem }) {
  useStore($lang)
  const reference = useContext(KernelResultReferenceContext)?.text
  const [position, setPosition] = useState<{ top: number; left: number }>()
  const [notice, setNotice] = useState<{ text: string; failure?: true }>()
  const trigger = useRef<HTMLButtonElement>(null)
  const text = useMemo(() => kernelOutputText(item), [item])
  if (!text) return null

  function close(restoreFocus = true) {
    setPosition(undefined)
    if (restoreFocus) trigger.current?.focus()
  }
  const quote = (explain: boolean) => {
    setNotice(undefined)
    try {
      reference?.({ outputId: item.id, text }, explain)
      close(false)
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : t("无法定位本次输出"), failure: true })
      close()
    }
  }

  return <div className="kernel-text-actions">
    <Button ref={trigger} size="sm" variant="ghost" aria-label={t("输出操作")} aria-haspopup="menu" aria-expanded={!!position}
      onClick={event => {
        const anchor = event.currentTarget.getBoundingClientRect()
        setNotice(undefined)
        setPosition({ top: anchor.bottom, left: anchor.left })
      }}>⋯</Button>
    {position ? <SessionMenu label={t("输出操作")} position={position} onClose={close} restoreFocus={() => trigger.current?.focus()}>
      {reference ? <>
        <Button role="menuitem" size="sm" variant="ghost" onClick={() => quote(false)}>{t("询问这条结果")}</Button>
        <Button role="menuitem" size="sm" variant="ghost" onClick={() => quote(true)}>{t("解释本次输出")}</Button>
      </> : null}
      <Button role="menuitem" size="sm" variant="ghost" onClick={async () => {
        close()
        try { await navigator.clipboard.writeText(text); setNotice({ text: t("已复制输出文本") }) }
        catch { setNotice({ text: t("复制失败，请导出文本"), failure: true }) }
      }}>{t("复制输出文本")}</Button>
      <Button role="menuitem" size="sm" variant="ghost" onClick={() => {
        close()
        exportText(item, text)
      }}>{t("导出当前输出")}</Button>
    </SessionMenu> : null}
    {notice ? <span role={notice.failure ? 'alert' : 'status'} className="hint">{notice.text}</span> : null}
  </div>
}
