import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import type { EditorView } from '@codemirror/view'
import {
  SELECTION_INSTRUCTION_LENGTH, type SelectionProgressRequest, type SelectionRewriteRequest,
} from '../protocol/selection-rewrite.js'
import type { CodeDocument } from './state/code-editor.js'
import { rewriteCandidate, rewriteSourceCurrent, type SelectionRewriteCandidate, type SelectionRewriteSource } from './editor-selection-rewrite-model.js'
import { DiffLines } from './code-editor-diff.js'
import { Button } from './primitives.js'
import { t } from './i18n/index.js'

export interface SelectionRewritePort {
  suggest: (request: SelectionRewriteRequest) => Promise<{ text: string }>
  progress: (request: SelectionProgressRequest) => Promise<{ text: string }>
}

type Pending = {
  request: Pick<SelectionRewriteRequest, 'sessionId' | 'requestId'>
  port: SelectionRewritePort
  timer?: ReturnType<typeof setTimeout>
}

function SelectionReview({ candidate, apply, close }: {
  candidate: SelectionRewriteCandidate
  apply: (run: boolean) => void
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [problem, setProblem] = useState('')
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  const adopt = (run: boolean) => {
    try { apply(run); close() } catch (error) { setProblem(error instanceof Error ? error.message : String(error)) }
  }
  return createPortal(<dialog ref={ref} className="code-editor-diff" aria-label={t('审阅选区改写')}
    onCancel={event => { event.preventDefault(); close() }}>
    <header><strong>{t('审阅选区改写')}</strong><Button size="sm" variant="ghost" onClick={close}>{t('取消')}</Button></header>
    <DiffLines lines={candidate.lines} />
    {problem ? <p role="alert" className="field-error">{problem}</p> : null}
    <footer>
      <Button size="sm" variant="ghost" onClick={() => adopt(true)}>{t('应用并运行改写选区')}</Button>
      <Button size="sm" variant="primary" onClick={() => adopt(false)}>{t('应用选区改写')}</Button>
    </footer>
  </dialog>, document.body)
}

export function EditorSelectionRewrite({ source, draft, editor, port, adopt, close, mode = "rewrite" }: {
  mode?: "rewrite" | "explain" | "optimize"
  source: SelectionRewriteSource
  draft: CodeDocument
  editor: RefObject<EditorView | null>
  port: SelectionRewritePort
  adopt: (candidate: SelectionRewriteCandidate, run: boolean) => void
  close: () => void
}) {
  const panel = useRef<HTMLElement>(null)
  const instructionRef = useRef<HTMLInputElement>(null)
  const pending = useRef<Pending>(undefined)
  const latest = useRef({ draft, adopt, close })
  latest.current = { draft, adopt, close }
  const explain = mode === "explain"
  const [answer, setAnswer] = useState("")
  const [instruction, setInstruction] = useState(explain ? t("请解释选中代码的作用、输入和输出。")
    : mode === "optimize" ? t("保持结果和接口不变，优化选中代码的可读性和效率。") : "")
  const [preview, setPreview] = useState<SelectionRewriteCandidate>()
  const [partial, setPartial] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const stale = !editor.current || !rewriteSourceCurrent(source, editor.current.state, draft)

  const stopPending = () => {
    const job = pending.current
    if (!job) return
    pending.current = undefined
    clearTimeout(job.timer)
    void job.port.progress({ ...job.request, stop: true }).catch(() => {})
  }
  const stop = () => { stopPending(); setBusy(false); setPartial('') }
  const dismiss = () => { stopPending(); close() }
  useEffect(() => {
    if (!explain) return
    const frame = requestAnimationFrame(() => void generate())
    return () => cancelAnimationFrame(frame)
  }, [explain])
  useEffect(() => stopPending, [])
  useEffect(() => { if (stale) stop() }, [stale])
  useLayoutEffect(() => {
    const view = editor.current
    const node = panel.current
    if (!view || !node) return
    const place = () => {
      const rect = view.dom.getBoundingClientRect()
      const gap = 8
      const edge = Math.min(rect.right, window.innerWidth - gap)
      const left = Math.max(rect.left, gap)
      const width = Math.min(480, Math.max(0, edge - left))
      const caret = view.coordsAtPos(Math.min(source.to, view.state.doc.length))
      const start = view.coordsAtPos(Math.min(source.from, view.state.doc.length))
      const top = Math.max(rect.top, gap)
      const bottom = Math.min(rect.bottom, window.innerHeight - gap)
      const above = Math.max(0, (start?.top ?? caret?.top ?? top) - top - gap)
      const below = Math.max(0, bottom - (caret?.bottom ?? top) - gap)
      node.style.width = width + 'px'
      node.style.left = Math.max(left, Math.min(caret?.left ?? rect.left, edge - width)) + 'px'
      const preferAbove = below < node.scrollHeight && above > below
      node.style.maxHeight = Math.max(100, preferAbove ? above : below) + 'px'
      const preferredTop = preferAbove ? (start?.top ?? caret?.top ?? bottom) - gap - node.offsetHeight : (caret?.bottom ?? top) + gap
      node.style.top = Math.max(top, Math.min(preferredTop, bottom - node.offsetHeight)) + 'px'
    }
    place()
    const resize = new ResizeObserver(place)
    resize.observe(view.dom)
    resize.observe(node)
    window.addEventListener('resize', place)
    document.addEventListener('scroll', place, true)
    instructionRef.current?.focus({ preventScroll: true })
    return () => {
      resize.disconnect()
      window.removeEventListener('resize', place)
      document.removeEventListener('scroll', place, true)
    }
  }, [editor, source, preview, stale])

  async function generate() {
    if (stale || pending.current || !instruction.trim()) return
    const job: Pending = { request: { sessionId: source.context.sessionId, requestId: crypto.randomUUID() }, port }
    pending.current = job
    setBusy(true); setProblem(''); setPartial('')
    const poll = async () => {
      if (pending.current !== job) return
      try {
        const result = await job.port.progress(job.request)
        if (pending.current === job) setPartial(result.text)
      } catch { /* The suggestion request reports provider errors. */ }
      if (pending.current === job) job.timer = setTimeout(() => void poll(), 180)
    }
    job.timer = setTimeout(() => void poll(), 180)
    try {
      const result = await port.suggest({ ...source.context, ...job.request, ...(explain ? {explain:true as const} : {}), instruction: instruction.trim() })
      if (pending.current !== job) return
      const view = editor.current
      if (!view || view.composing || !rewriteSourceCurrent(source, view.state, latest.current.draft)) {
        throw new Error(t('选区或草稿已变化，请重新请求改写'))
      }
      if (explain) {
        setAnswer(result.text)
        return
      }
      const candidate = rewriteCandidate(result.text, source)
      if (candidate.review || mode === "optimize") setPreview(candidate)
      else { latest.current.adopt(candidate, false); latest.current.close() }
    } catch (error) {
      if (pending.current === job) setProblem(error instanceof Error ? error.message : String(error))
    } finally {
      clearTimeout(job.timer)
      if (pending.current === job) {
        pending.current = undefined
        setBusy(false); setPartial('')
      }
    }
  }

  if (preview && !stale) return <SelectionReview candidate={preview} close={close}
    apply={run => adopt(preview, run)} />
  return createPortal(<section className="code-selection-rewrite" ref={panel} aria-label={explain ? t('代码说明') : t('AI 选区改写')}
    onKeyDown={event => {
      if (event.key !== 'Escape' || event.nativeEvent.isComposing) return
      event.stopPropagation()
      event.preventDefault()
      if (busy) stop(); else dismiss()
    }}>
    {explain ? <>
      <div className="code-selection-rewrite-actions">
        <strong>{t('代码说明')}</strong>
        <Button size="sm" variant="ghost" onClick={dismiss}>{t('关闭')}</Button>
      </div>
      {!stale && <div className="code-explanation" role="status">{busy ? partial || t('正在解读…') : answer}</div>}
    </> : <>
    <form onSubmit={event => { event.preventDefault(); void generate() }}>
      <p>{t('当前模型将收到选区、邻近代码和相关定义。')}</p>
      <input ref={instructionRef} className="control" disabled={stale} readOnly={busy} value={instruction}
        maxLength={SELECTION_INSTRUCTION_LENGTH} onChange={event => setInstruction(event.target.value)}
        aria-label={t('选区改写要求')} placeholder={t('选区改写要求')} />
      <div className="code-selection-rewrite-actions">
        {busy
          ? <Button key="abort" type="button" size="sm" variant="ghost" onClick={event => {
            event.preventDefault()
            stop()
            instructionRef.current?.focus()
          }}>{t('终止改写')}</Button>
          : <Button key="submit" type="submit" size="sm" variant="primary" disabled={stale || !instruction.trim()}>{t('直接改写选区')}</Button>}
        <Button type="button" size="sm" variant="ghost" onClick={dismiss}>{t('取消')}</Button>
      </div>
    </form>
    {busy ? <p role="status">{t('正在改写选区…')}</p> : null}
    {busy && partial ? <pre aria-label={t('流式改写建议')}>{partial}</pre> : null}
    </>}
    {stale || problem ? <p role="alert" className="field-error">{stale ? t('选区或草稿已变化，请重新请求改写') : problem}</p> : null}
  </section>, document.body)
}
