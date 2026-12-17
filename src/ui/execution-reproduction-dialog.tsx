import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button } from './primitives.js'
import { 关闭图标 } from './icons.js'
import { t, tf } from './i18n/index.js'
import { packExecution, type ExecutionCell, type ExecutionEnvironment } from './execution-reproduction-pack.js'

export type LoadExecutionEnvironment = (language: ExecutionCell['language'], instanceId: string) => Promise<ExecutionEnvironment | undefined>

export function ExecutionReproductionDialog({ cell, loadEnvironment, onClose }: {
  cell: ExecutionCell
  loadEnvironment: LoadExecutionEnvironment
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useId()
  const [inputs, setInputs] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string>()
  const [error, setError] = useState<string>()
  const owner = useRef<AbortController | null>(null)
  useEffect(() => {
    const node = dialog.current
    const focus = document.activeElement
    node?.showModal()
    return () => {
      owner.current?.abort()
      node?.close()
      if (focus instanceof HTMLElement) focus.focus()
    }
  }, [])

  async function download() {
    if (owner.current && !owner.current.signal.aborted) return
    const controller = new AbortController()
    owner.current = controller
    setBusy(true)
    setMessage(undefined)
    setError(undefined)
    try {
      const instance = cell.outputs[0]?.kernelInstanceId
      const environment = instance ? await loadEnvironment(cell.language, instance).catch(() => undefined) : undefined
      if (controller.signal.aborted) return
      const bytes = await packExecution(cell, inputs, environment)
      if (controller.signal.aborted) return
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }))
      const link = document.createElement('a')
      link.href = url
      link.download = `ecoai-execution-${cell.n}.zip`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
      setMessage(environment ? t('已生成复现 ZIP') : t('已生成复现 ZIP，原内核环境快照不可用'))
    } catch (issue) {
      if (!controller.signal.aborted) setError(issue instanceof Error ? issue.message : String(issue))
    } finally {
      if (!controller.signal.aborted) setBusy(false)
      if (owner.current === controller) owner.current = null
    }
  }

  return createPortal(<dialog ref={dialog} className="execution-reproduction-dialog" aria-labelledby={title}
    onCancel={event => { event.preventDefault(); onClose() }}>
    <header>
      <h2 id={title}>{t('打包本次执行')}</h2>
      <Button size="icon" variant="ghost" aria-label={t('关闭执行打包窗口')} onClick={onClose}><关闭图标 /></Button>
    </header>
    <p>{tf('第 {0} 次执行 · {1}', cell.n, cell.language === 'R' ? 'R' : 'Python')}</p>
    <p className="hint">{t('压缩包包含记录的代码、输出和可用的内核环境。导出前请核对内容。')}</p>
    <label>
      {t('附加输入文件')}
      <input className="control" type="file" multiple disabled={busy}
        onChange={event => { setInputs(Array.from(event.currentTarget.files ?? [])); setMessage(undefined); setError(undefined) }} />
    </label>
    <p className="hint">{t('所选文件是导出时的副本。此功能不会重跑分析。')}</p>
    {message ? <p role="status">{message}</p> : null}
    {error ? <p role="alert">{error}</p> : null}
    <footer>
      <Button variant="primary" disabled={busy} onClick={() => void download()}>{busy ? t('正在整理执行记录…') : t('生成复现 ZIP')}</Button>
    </footer>
  </dialog>, document.body)
}
