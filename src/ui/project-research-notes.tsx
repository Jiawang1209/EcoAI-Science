import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ProjectResearchRules } from './project-research-rules.js'
import { Button } from './primitives.js'
import { 关闭图标, 笔记本文件图标 } from './icons.js'
import { t } from './i18n/index.js'
import { researchNoteDraft, researchNoteKey, researchNoteLimit, type ResearchWorkspace } from './project-research.js'

export function ProjectResearchNotes({ scope, hints, insert }: {
  scope: ResearchWorkspace
  hints: () => string
  insert: (text: string) => boolean
}) {
  const [open, setOpen] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  return <>
    <Button ref={opener} size="icon" variant="ghost" aria-label={t('项目研究笔记')}
      aria-haspopup="dialog" data-tooltip={t('项目研究笔记')} onClick={() => setOpen(true)}>
      <笔记本文件图标 />
    </Button>
    {open ? <NoteDialog scope={scope} hints={hints} insert={insert} onClose={() => setOpen(false)} returnFocus={() => opener.current?.focus()} /> : null}
  </>
}

function readNote(key: string) {
  try {
    const saved = localStorage.getItem(key)
    return { saved, available: true }
  } catch {
    return { saved: null, available: false }
  }
}

function NoteDialog({ scope, hints, insert, onClose, returnFocus }: {
  scope: ResearchWorkspace
  hints: () => string
  insert: (text: string) => boolean
  onClose: () => void
  returnFocus: () => void
}) {
  const key = researchNoteKey(scope)
  const title = useId()
  const [baseline, setBaseline] = useState(() => readNote(key))
  const [text, setText] = useState(() => baseline.saved?.slice(0, researchNoteLimit) ?? hints())
  const [notice, setNotice] = useState<string>()
  const [confirmClear, setConfirmClear] = useState(false)
  const [showRules, setShowRules] = useState(false)
  const modal = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    const dialog = modal.current
    const restore = returnFocus
    dialog?.showModal()
    input.current?.focus()
    return () => { dialog?.close(); restore() }
  }, [])

  const change = (value: string) => { setText(value); setNotice(undefined); setConfirmClear(false) }
  const persist = (clear: boolean) => {
    try {
      if (!baseline.available) throw new Error('Storage is unavailable')
      if (localStorage.getItem(key) !== baseline.saved) {
        setNotice(t('研究笔记已在其他窗口修改，请重新打开此笔记'))
        return
      }
      if (clear) localStorage.removeItem(key)
      else localStorage.setItem(key, text)
      if (clear) change('')
      setBaseline({ saved: clear ? null : text, available: true })
      setNotice(clear ? t('项目笔记已清除') : t('研究笔记已保存在本机'))
    } catch {
      setNotice(t('无法写入本机存储'))
    } finally { setConfirmClear(false) }
  }

  return createPortal(
    <dialog ref={modal} className="project-research-dialog" aria-labelledby={title}
      onCancel={event => { event.preventDefault(); onClose() }}>
      <header>
        <h2 id={title}>{t('项目研究笔记')}</h2>
        <Button variant="ghost" size="icon" aria-label={t('关闭项目笔记')} onClick={onClose}><关闭图标 /></Button>
      </header>
      <p className="project-research-path">{scope.path}</p>
      <div className="project-research-actions">
        <Button variant="ghost" size="sm" aria-pressed={!showRules}
          onClick={() => setShowRules(false)}>{t('查看分析笔记')}</Button>
        <Button variant="ghost" size="sm" aria-pressed={showRules}
          onClick={() => setShowRules(true)}>{t('项目研究规则')}</Button>
      </div>
      <div className="project-research-note-panel" hidden={showRules}>
        <p className="hint">{t('笔记按工作区保存在本机。历史线索来自执行过的代码，请核对后再带入对话。')}</p>
        <textarea className="control" ref={input} rows={8} aria-label={t('分析进度笔记')}
          maxLength={researchNoteLimit} value={text} onChange={event => change(event.currentTarget.value)} />
        {notice ? <p role="status">{notice}</p> : null}
        {confirmClear ? <div className="project-research-actions">
          <Button size="sm" onClick={() => setConfirmClear(false)}>{t('保留项目笔记')}</Button>
          <Button variant="danger" size="sm" onClick={() => persist(true)}>{t('确认清除笔记')}</Button>
        </div> : null}
        <footer>
          <Button size="sm" variant="ghost" onClick={() => change(hints())}>{t('重新提取线索')}</Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirmClear(true)} disabled={baseline.saved === null}>{t('清除项目笔记')}</Button>
          <Button size="sm" disabled={!text.trim()} onClick={() => persist(false)}>{t('保存研究笔记')}</Button>
          <Button size="sm" variant="primary" disabled={!text.trim()} onClick={() => {
            if (insert(researchNoteDraft(text))) onClose()
            else setNotice(t('请先处理当前草稿，再带入研究笔记'))
          }}>{t('带入分析笔记')}</Button>
        </footer>
      </div>
      {showRules ? <ProjectResearchRules scope={scope} /> : null}
    </dialog>, document.body,
  )
}
