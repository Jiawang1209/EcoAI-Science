import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  PROJECT_REWRITE_FILES, PROJECT_REWRITE_INSTRUCTION_LENGTH, ProjectRewriteRequest, type ProjectRewriteProgress,
} from '../protocol/project-rewrite.js'
import type { CodeDocument, ProjectDraftChange } from './state/code-editor.js'
import { DiffLines } from './code-editor-diff.js'
import { applyProjectBlocks, projectRevisions, type ProjectRevision } from './editor-project-rewrite-model.js'
import { scriptTabName } from './editor-script-tabs.js'
import { Button } from './primitives.js'
import { t, tf } from './i18n/index.js'

export interface ProjectRewritePort {
  suggest: (request: ProjectRewriteRequest) => Promise<{ text: string }>
  progress: (request: ProjectRewriteProgress) => Promise<{ text: string }>
}

interface Review {
  sources: CodeDocument[]
  files: ProjectRevision[]
}

function ProjectReview({ review, adopt, close }: {
  review: Review
  adopt: (sources: readonly CodeDocument[], changes: readonly ProjectDraftChange[]) => void
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [excluded, setExcluded] = useState<ReadonlySet<string>>(() => new Set())
  const [omitted, setOmitted] = useState<Record<string, number[]>>({})
  const [active, setActive] = useState(review.files[0]!.id)
  const [problem, setProblem] = useState('')
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])
  const file = review.files.find(item => item.id === active)!
  const selected = review.files.filter(item => !excluded.has(item.id) && (omitted[item.id]?.length ?? 0) < item.blocks.length)
  return createPortal(<dialog ref={dialog} className="code-editor-diff" aria-label={t('审阅多脚本改写')}
    onCancel={event => { event.preventDefault(); close() }}>
    <header>
      <strong>{t('审阅多脚本改写')}</strong>
      <Button size="sm" variant="ghost" onClick={close}>{t('取消')}</Button>
    </header>
    <div className="code-project-review">
      <fieldset className="code-project-draft-list">
        <legend>{t('采用的脚本变更')}</legend>
        {review.files.map(item => <label key={item.id} title={item.label}>
          <input type="checkbox" checked={!excluded.has(item.id)} onChange={event => {
            const next = new Set(excluded)
            if (event.target.checked) { next.delete(item.id); setActive(item.id) } else next.add(item.id)
            setExcluded(next)
          }} />
          <span>{item.label}</span>
        </label>)}
      </fieldset>
      <label className="code-project-review-choice">{t('当前差异脚本')}
        <select className="control" value={active} onChange={e => setActive(e.target.value)}>
          {review.files.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </label>
      <DiffLines key={file.id} lines={file.lines} decision={{
        omitted: omitted[file.id] ?? [], disabled: excluded.has(file.id),
        update: values => setOmitted(current => ({ ...current, [file.id]: values })),
      }} />
    </div>
    {problem ? <p role="alert" className="field-error">{problem}</p> : null}
    <footer><Button size="sm" variant="primary" disabled={!selected.length} onClick={() => {
      try {
        adopt(review.sources, selected.map(item => ({ id: item.id, before: item.before, after: applyProjectBlocks(item, omitted[item.id] ?? []) })))
        close()
      } catch (error) { setProblem(error instanceof Error ? error.message : String(error)) }
    }}>{t('采用勾选的变更')}</Button></footer>
  </dialog>, document.body)
}

type Job = {
  identity: Pick<ProjectRewriteRequest, 'sessionId' | 'requestId'>
  port: ProjectRewritePort
  timer?: ReturnType<typeof setTimeout>
}

export function EditorProjectRewrite({ draft, documents, port, adopt, close }: {
  draft: CodeDocument
  documents: readonly CodeDocument[]
  port: ProjectRewritePort
  adopt: (sources: readonly CodeDocument[], changes: readonly ProjectDraftChange[]) => void
  close: () => void
}) {
  const [chosen, setChosen] = useState<ReadonlySet<string>>(() => new Set([draft.id]))
  const [instruction, setInstruction] = useState('')
  const [partial, setPartial] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const [review, setReview] = useState<Review>()
  const pending = useRef<Job>(undefined)
  const input = useRef<HTMLTextAreaElement>(null)
  const sources = documents.filter(item => chosen.has(item.id))
  const names = documents.map(scriptTabName)
  const labels = new Map(documents.map((item, index) => {
    const name = names[index]!
    return [item.id, names.indexOf(name) === names.lastIndexOf(name) ? name : item.path ?? item.draftPath ?? name]
  }))
  const locked = sources.some(source => source.running || source.saving)
  const stopPending = () => {
    const job = pending.current
    if (!job) return
    pending.current = undefined
    clearTimeout(job.timer)
    void job.port.progress({ ...job.identity, stop: true }).catch(() => {})
  }
  const stop = () => { stopPending(); setBusy(false); setPartial(''); input.current?.focus() }
  const dismiss = () => { stopPending(); close() }
  useEffect(() => {
    input.current?.focus()
    return stopPending
  }, [])

  async function generate() {
    if (pending.current || locked || !draft.scope.sessionId) return
    const identity = { sessionId: draft.scope.sessionId, requestId: crypto.randomUUID() }
    const fileNames = sources.map(source => scriptTabName(source, documents.indexOf(source)))
    const request = ProjectRewriteRequest.safeParse({ ...identity, instruction,
      files: sources.map((source, i) => ({ id: i, name: fileNames[i], language: source.language, text: source.text })),
    })
    if (!request.success) {
      setProblem(t('所选草稿超出改写范围，请减少脚本或缩短内容'))
      return
    }
    const job: Job = { identity, port }
    pending.current = job
    setBusy(true); setPartial(''); setProblem('')
    const poll = async () => {
      if (pending.current !== job) return
      try {
        const progress = await job.port.progress(job.identity)
        if (pending.current === job) setPartial(progress.text)
      } catch { /* The suggestion request reports provider errors. */ }
      if (pending.current === job) job.timer = setTimeout(() => void poll(), 180)
    }
    job.timer = setTimeout(() => void poll(), 180)
    try {
      const result = await port.suggest(request.data)
      if (pending.current !== job) return
      const files = projectRevisions(result.text, sources, sources.map((source, i) => labels.get(source.id) ?? fileNames[i]!))
      if (!files.length) throw new Error(t('AI 回复与原脚本相同，没有可应用的修改'))
      setReview({ sources, files })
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

  if (review) return <ProjectReview review={review} adopt={adopt} close={dismiss} />
  return <section className="code-editor-note code-project-rewrite" aria-label={t('AI 多脚本改写')} onKeyDown={event => {
    if (event.key !== 'Escape' || event.nativeEvent.isComposing) return
    event.stopPropagation()
    event.preventDefault()
    if (busy) stop(); else dismiss()
  }}>
    <form onSubmit={event => { event.preventDefault(); void generate() }}>
      <fieldset className="code-project-draft-list">
        <legend>{t('发送给模型的脚本草稿')}</legend>
        {documents.map(item => <label key={item.id} title={item.path ?? item.draftPath}>
          <input type="checkbox" checked={chosen.has(item.id)} disabled={busy || (!chosen.has(item.id) && sources.length >= PROJECT_REWRITE_FILES)}
            onChange={event => {
              const next = new Set(chosen)
              if (event.target.checked) next.add(item.id); else next.delete(item.id)
              setChosen(next)
            }} />
          <span>{labels.get(item.id)}</span>
        </label>)}
      </fieldset>
      <p>{tf('当前模型将收到选中脚本的完整草稿（{0} 份）。', sources.length)}</p>
      <textarea ref={input} className="control" rows={2} readOnly={busy} value={instruction}
        maxLength={PROJECT_REWRITE_INSTRUCTION_LENGTH} onChange={event => setInstruction(event.target.value)}
        aria-label={t('多脚本修改要求')} placeholder={t('多脚本修改要求')} />
      <div className="code-selection-rewrite-actions">
        {busy ? <Button key="abort" size="sm" onClick={event => { event.preventDefault(); stop() }}>{t('终止改写')}</Button>
          : <Button key="submit" type="submit" size="sm" variant="primary" disabled={locked || !instruction.trim() || !sources.length}>{t('生成多脚本改写')}</Button>}
        <Button size="sm" variant="ghost" onClick={dismiss}>{t('取消')}</Button>
      </div>
    </form>
    {locked ? <p role="status">{t('脚本正在保存或运行，请稍后应用修改')}</p> : null}
    {busy ? <p role="status">{t('正在生成多脚本改写…')}</p> : null}
    {busy && partial ? <pre className="code-project-progress" aria-label={t('流式改写建议')}>{partial}</pre> : null}
    {problem ? <p role="alert" className="field-error">{problem}</p> : null}
  </section>
}
