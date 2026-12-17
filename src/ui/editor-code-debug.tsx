import { useEffect, useRef, useState } from 'react'
import type { CodeDebugInput, CodeDebugResult } from '../protocol/code-debug.js'
import type { CodeDocument } from './state/code-editor.js'
import { Button } from './primitives.js'
import { msgid, t } from './i18n/index.js'

export type DebugEditorScript = (input: CodeDebugInput) => Promise<CodeDebugResult>
type Control = Exclude<CodeDebugInput['action'], 'start'>
const steps = { continue: msgid("继续运行"), next: msgid("单步跳过"), stepIn: msgid("单步进入"), stepOut: msgid("单步跳出") } as const
const statuses = { starting: msgid("正在启动调试器"), running: msgid("脚本正在运行"), paused: msgid("脚本已暂停"), finished: msgid("调试已结束"), failed: msgid("调试失败") } as const

export function EditorCodeDebug({ doc, cursor, debug, showLine }: {
  doc: CodeDocument
  cursor: () => { line: number }
  debug: DebugEditorScript
  showLine: (line: number) => void
}) {
  const sessionId = doc.scope.sessionId
  const port = useRef(debug); port.current = debug
  const reveal = useRef(showLine); reveal.current = showLine
  const ticket = useRef<string | undefined>(undefined)
  const shuttingDown = useRef<Promise<unknown> | undefined>(undefined)
  const [snapshot, setSnapshot] = useState<CodeDebugResult>()
  const [breakpoints, setBreakpoints] = useState<number[]>([])
  const [problem, setProblem] = useState<string>()
  const [busy, setBusy] = useState(false)
  const active = snapshot && snapshot.state !== 'finished' && snapshot.state !== 'failed'
  const saved = !!doc.path && !!doc.version && doc.savedText === doc.text && !doc.saving

  useEffect(() => {
    setBreakpoints([])
    setSnapshot(undefined)
    setProblem(undefined)
    const stopping = shuttingDown.current
    let disposed = false
    setBusy(!!stopping)
    if (stopping) void stopping.then(() => {
      if (shuttingDown.current === stopping) shuttingDown.current = undefined
      if (!disposed) setBusy(false)
    })
    return () => {
      disposed = true
      const id = ticket.current
      ticket.current = undefined
      if (id && sessionId) shuttingDown.current = port.current({ sessionId, ticket: id, action: 'stop' }).catch(() => undefined)
    }
  }, [sessionId, doc.path, doc.version, doc.text])

  const pausedLine = snapshot?.frames[0]?.current ? snapshot.frames[0].line : undefined
  useEffect(() => {
    if (pausedLine !== undefined) reveal.current(pausedLine)
  }, [pausedLine])

  useEffect(() => {
    const id = ticket.current
    if (!active || busy || !id || !sessionId) return
    let disposed = false
    let timer: ReturnType<typeof setTimeout>
    const poll = async () => {
      if (disposed || ticket.current !== id) return
      try {
        const state = await port.current({ sessionId, ticket: id, action: 'state' })
        if (disposed || ticket.current !== id) return
        setSnapshot(state)
        if (state.state === 'finished' || state.state === 'failed') ticket.current = undefined
        else timer = setTimeout(() => void poll(), 250)
      } catch (error) {
        if (disposed || ticket.current !== id) return
        ticket.current = undefined
        setProblem(error instanceof Error ? error.message : String(error))
        setSnapshot(undefined)
      }
    }
    timer = setTimeout(() => void poll(), 250)
    return () => { disposed = true; clearTimeout(timer) }
  }, [active, busy, sessionId])

  const run = async (input: CodeDebugInput) => {
    setBusy(true); setProblem(undefined)
    try {
      const result = await debug(input)
      if (ticket.current !== input.ticket) {
        if (input.action === 'start') void debug({ sessionId: input.sessionId, ticket: input.ticket, action: 'stop' }).catch(() => undefined)
        return
      }
      setSnapshot(result)
      if (result.state === 'finished' || result.state === 'failed') {
        ticket.current = undefined
        setBusy(false)
      }
    } catch (error) {
      if (ticket.current !== input.ticket) return
      setProblem(error instanceof Error ? error.message : String(error))
      setSnapshot(undefined)
      ticket.current = undefined
      setBusy(false)
    } finally {
      if (ticket.current === input.ticket) setBusy(false)
    }
  }

  const start = () => {
    if (!sessionId || !saved || doc.running || !doc.path || !doc.version || ticket.current) return
    const id = crypto.randomUUID()
    ticket.current = id
    setSnapshot(undefined)
    void run({ sessionId, ticket: id, action: 'start', path: doc.path, version: doc.version, breakpoints })
  }
  const control = (action: Control) => {
    if (sessionId && ticket.current) void run({ sessionId, ticket: ticket.current, action })
  }
  const toggle = () => {
    const { line } = cursor()
    setBreakpoints(current => current.includes(line) ? current.filter(item => item !== line) :
      current.length < 100 ? [...current, line].sort((a, b) => a - b) : current)
  }

  return <section className="editor-analysis-panel" aria-label={t("Python 断点调试")}>
    <header>
      <Button size="sm" variant="ghost" onClick={toggle} disabled={busy || !!active}>{t("切换当前行断点")}</Button>
      <Button size="sm" variant="primary" onClick={start} disabled={busy || !!active || !saved || doc.running}>{t("启动调试")}</Button>
      {active ? <Button size="sm" variant="ghost" disabled={busy} onClick={() => control('stop')}>{t("终止调试")}</Button> : null}
      {snapshot?.state === 'paused' ? Object.entries(steps).map(([action, label]) =>
        <Button key={action} size="sm" variant="ghost" disabled={busy} onClick={() => control(action as keyof typeof steps)}>{t(label)}</Button>) : null}
    </header>
    <p>{saved ? t("调试会运行已保存的脚本。关闭面板会停止调试。") : t("保存工作区内的 Python 脚本后可调试")}</p>
    {breakpoints.length ? <div role="status" aria-label={t("已设断点")}>{breakpoints.map(line => 'L' + line).join(' · ')}</div> : null}
    {problem ? <p role="alert" className="field-error">{problem}</p> : null}
    {snapshot ? <p role="status">{t(statuses[snapshot.state])}</p> : null}
    {snapshot?.frames.length ? <div role="region" aria-label={t("调用栈")}>
      {snapshot.frames.map((frame, index) => <p key={index}>{frame.name} {frame.path} L{frame.line}</p>)}
    </div> : null}
    {snapshot?.locals.length ? <div role="region" aria-label={t("局部变量")}>
      {snapshot.locals.map((variable, index) => <p key={index}>{variable.name} = {variable.value}</p>)}
    </div> : null}
    {snapshot?.output ? <pre aria-label={t("调试输出")}>{snapshot.output}</pre> : null}
  </section>
}
