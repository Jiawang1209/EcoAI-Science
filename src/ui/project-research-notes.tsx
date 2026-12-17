import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ProjectResearchRules } from './project-research-rules.js'
import { Button } from './primitives.js'
import { 关闭图标, 笔记本文件图标 } from './icons.js'
import { t } from './i18n/index.js'
import { researchNoteDraft, researchNoteKey, researchNoteLimit, sessionResearchNoteKey, type ResearchWorkspace } from './project-research.js'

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
    {open ? <ResearchNoteDialog workspace={scope} hints={hints} insert={insert} onClose={() => setOpen(false)} returnFocus={() => opener.current?.focus()} /> : null}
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

export function ResearchNoteDialog({ workspace, sessionId, hints, insert, onClose, returnFocus }: {
  hints: () => string
  insert: (text: string) => boolean
  onClose: () => void
  returnFocus: () => void
} & ({ workspace: ResearchWorkspace; sessionId?: never } | { workspace?: never; sessionId: string })) {
  const key = workspace ? researchNoteKey(workspace) : sessionResearchNoteKey(sessionId)
  const heading = workspace ? t('项目研究笔记') : t('会话分析进度')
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
      setNotice(clear ? (workspace ? t('项目笔记已清除') : t('会话分析进度已清除')) : t('研究笔记已保存在本机'))
    } catch {
      setNotice(t('无法写入本机存储'))
    } finally { setConfirmClear(false) }
  }

  return createPortal(
    <dialog ref={modal} className="project-research-dialog" aria-labelledby={title}
      onCancel={event => { event.preventDefault(); onClose() }}>
      <header>
        <h2 id={title}>{heading}</h2>
        <Button variant="ghost" size="icon" aria-label={workspace ? t('关闭项目笔记') : t('收起分析进度')}
          onClick={onClose}><关闭图标 /></Button>
      </header>
      {workspace ? <>
        <p className="project-research-path">{workspace.path}</p>
        <div className="project-research-actions">
          <Button variant="ghost" size="sm" aria-pressed={!showRules}
            onClick={() => setShowRules(false)}>{t('查看分析笔记')}</Button>
          <Button variant="ghost" size="sm" aria-pressed={showRules}
            onClick={() => setShowRules(true)}>{t('项目研究规则')}</Button>
        </div>
      </> : null}
      <div className="project-research-note-panel" hidden={showRules}>
        <p className="hint">{workspace
          ? t('笔记按工作区保存在本机。历史线索来自执行过的代码，请核对后再带入对话。')
          : t('笔记按会话保存在本机。历史线索来自本会话执行过的代码。')}</p>
        <textarea className="control" ref={input} rows={8} aria-label={t('分析进度笔记')}
          maxLength={researchNoteLimit} value={text} onChange={event => change(event.currentTarget.value)} />
        {notice ? <p role="status">{notice}</p> : null}
        {confirmClear ? <div className="project-research-actions">
          <Button size="sm" onClick={() => setConfirmClear(false)}>
            {workspace ? t('保留项目笔记') : t('保留会话笔记')}
          </Button>
          <Button variant="danger" size="sm" onClick={() => persist(true)}>{t('确认清除笔记')}</Button>
        </div> : null}
        <footer>
          <Button size="sm" variant="ghost" onClick={() => change(hints())}>{t('重新提取线索')}</Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirmClear(true)} disabled={baseline.saved === null}>
            {workspace ? t('清除项目笔记') : t('清除本机会话笔记')}
          </Button>
          <Button size="sm" disabled={!text.trim()} onClick={() => persist(false)}>
            {workspace ? t('保存研究笔记') : t('记住本次进度')}
          </Button>
          <Button size="sm" variant="primary" disabled={!text.trim()} onClick={() => {
            if (insert(researchNoteDraft(text, workspace ? 'workspace' : 'session'))) onClose()
            else setNotice(t('请先处理当前草稿，再带入研究笔记'))
          }}>{t('带入分析笔记')}</Button>
        </footer>
      </div>
      {workspace && showRules ? <ProjectResearchRules scope={workspace} /> : null}
    </dialog>, document.body,
  )
}
