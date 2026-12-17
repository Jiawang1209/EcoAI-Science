import { useEffect, useRef, useState } from 'react'
import { SCRIPT_FORMAT_MAX_LENGTH, type ScriptFormatInput, type ScriptFormatResult } from '../protocol/code-format.js'
import type { CodeDocument } from './state/code-editor.js'
import { scriptEditDiff, type ScriptDiffLine } from './code-editor-ai.js'
import { DraftChangeReview } from './code-editor-diff.js'
import { Button } from './primitives.js'
import { t, tf } from './i18n/index.js'

export type PreviewEditorFormat = (input: ScriptFormatInput) => Promise<ScriptFormatResult>
type Review = ScriptFormatResult & { lines: ScriptDiffLine[] }

export function EditorFormatPreview({ source, current, preview, apply, close }: {
  source: CodeDocument; current: CodeDocument; preview: PreviewEditorFormat
  apply: (before: CodeDocument, after: string) => void
  close: () => void
}) {
  const previewPort = useRef(preview)
  previewPort.current = preview
  const [review, setReview] = useState<Review>()
  const [note, setNote] = useState('')
  const [problem, setProblem] = useState('')
  useEffect(() => {
    const { scope, language, text } = source
    if (!scope.sessionId || (language !== 'python' && language !== 'R')) return
    if (text.length > SCRIPT_FORMAT_MAX_LENGTH) {
      setProblem(t('脚本或格式化结果超过预览上限'))
      return
    }
    let live = true
    void previewPort.current({ sessionId: scope.sessionId, language, text }).then(response => {
      if (!live) return
      if (response.text === text) setNote(tf('草稿已符合 {0} 格式', response.formatter))
      else setReview({ ...response, lines: scriptEditDiff(text, response.text) })
    }).catch(error => {
      if (live) setProblem(error instanceof Error ? error.message : String(error))
    })
    return () => { live = false }
  }, [source])
  const stale = current.id !== source.id || current.text !== source.text || current.version !== source.version ||
    current.path !== source.path || current.scope.key !== source.scope.key
  if (review && !stale) return <DraftChangeReview title={t('脚本格式化差异')} detail={review.formatter}
    lines={review.lines} confirmLabel={t('将格式化应用到草稿')} close={close} adopt={() => apply(source, review.text)} />
  return <div className="code-editor-note">
    {stale || problem ? <p className="field-error" role="alert">{stale ? t('草稿已变化，请重新生成格式化预览') : problem}</p> :
      <p role="status">{note || t('正在生成格式化差异…')}</p>}
    <Button size="sm" variant="ghost" onClick={close}>{t('取消')}</Button>
  </div>
}
