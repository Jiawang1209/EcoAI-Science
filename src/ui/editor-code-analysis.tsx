import { useEffect, useRef, useState } from 'react'
import type { CodeAnalysisInput, CodeAnalysisPoint, CodeAnalysisResult } from '../protocol/code-analysis.js'
import type { CodeDocument } from './state/code-editor.js'
import { Button } from './primitives.js'
import { t, tf } from './i18n/index.js'

export type AnalyzeEditorDraft = (request: CodeAnalysisInput) => Promise<CodeAnalysisResult>

export function EditorCodeAnalysis({ doc, cursor, analyze, jump }: {
  doc: CodeDocument
  cursor: () => { line: number; column: number }
  analyze: AnalyzeEditorDraft
  jump: (point: CodeAnalysisPoint) => Promise<void>
}) {
  const active = useRef(doc)
  active.current = doc
  const ticket = useRef(0)
  const [result, setResult] = useState<{ source: string; data: CodeAnalysisResult }>()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string>()

  const inspect = async () => {
    if (!doc.scope.sessionId || (doc.language !== 'python' && doc.language !== 'R')) return
    const { line, column } = cursor()
    const id = ++ticket.current
    setBusy(true)
    setProblem(undefined)
    setResult(undefined)
    try {
      const response = await analyze({
        sessionId: doc.scope.sessionId, language: doc.language, text: doc.text, line, column,
        ...(doc.path ? { path: doc.path } : {}),
      })
      if (ticket.current === id && active.current.text === doc.text) setResult({ source: doc.text, data: response })
    } catch (error) {
      if (ticket.current === id && active.current.text === doc.text) setProblem(error instanceof Error ? error.message : String(error))
    } finally {
      if (ticket.current === id) setBusy(false)
    }
  }

  useEffect(() => {
    void inspect()
    return () => { ticket.current++ }
  }, [])

  const data = result?.source === doc.text ? result.data : undefined
  const renderPositions = (label: string, points: readonly CodeAnalysisPoint[]) => points.length ? (
    <section aria-label={label}>
      <strong>{label}</strong>
      <ul className="editor-analysis-locations">
        {points.map((point, index) => <li key={index}>
          <Button variant="ghost" size="sm" onClick={() => {
            setProblem(undefined)
            void jump(point).catch((error: unknown) => setProblem(error instanceof Error ? error.message : String(error)))
          }}>
            {point.path ? point.path + ' · ' : ''}L{point.line} · {point.label}
          </Button>
        </li>)}
      </ul>
    </section>
  ) : null
  return <section className="editor-analysis-panel" aria-label={t('解释器分析结果')}>
    <header>
      {data ? <strong>{data.engine}</strong> : null}
      <Button size="sm" variant="ghost" disabled={busy} onClick={() => void inspect()}>{t('重新分析草稿')}</Button>
    </header>
    {busy ? <p role="status">{t('正在分析草稿…')}</p> : null}
    {problem ? <p className="field-error" role="alert">{problem}</p> : null}
    {result && !data ? <p className="hint">{t('草稿已更新，请重新分析')}</p> : null}
    {data && <>
      {data.signature ? <p><code>{data.signature}</code></p> : null}
      {data.documentation ? <pre>{data.documentation}</pre> : null}
      {data.completions.length ? <p>{tf('候选符号：{0}', data.completions.join(' · '))}</p> : null}
      {renderPositions(t('解析诊断'), data.issues)}
      {renderPositions(t('符号定义'), data.definitions)}
      {renderPositions(t('符号引用'), data.references)}
      {!data.issues.length ? <p className="hint">{t('草稿通过语法解析')}</p> : null}
    </>}
  </section>
}
