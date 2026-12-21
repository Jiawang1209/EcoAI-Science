import { useState } from "react"
import { 分析报告图标 } from "./icons.js"
import { Button } from "./primitives.js"
import { t } from "./i18n/index.js"

export type ReportOptions = { unavailable: string } | {
  disabled: boolean
  stale: boolean
  generate: () => Promise<void>
}

// The toolbar owns the job while its popover closes and reopens.
export function useReportAction(options: ReportOptions) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const reason = "unavailable" in options ? options.unavailable
    : pending ? t("正在生成报告…")
    : options.stale ? t("请先更新受影响的分析步骤")
    : options.disabled ? t("请等待会话就绪") : undefined
  const description = reason ?? t("用当前模型综合分析摘要和结果表，更新报告与 README。内容未变时复用已有报告。")
  const run = async () => {
    if (reason || "unavailable" in options) return
    setPending(true)
    setError("")
    try { await options.generate() }
    catch (e) { setError(e instanceof Error ? e.message : String(e)) }
    finally { setPending(false) }
  }
  return {pending, error, reason, description, run}
}

export function PublishAnalysis(props: ReportOptions) {
  const {pending, error, reason, description, run} = useReportAction(props)
  const label = t("生成报告")
  return <div className="files-publish">
    <Button type="button" variant="ghost" size="icon" aria-busy={pending} aria-disabled={!!reason} aria-label={label}
      aria-description={description} data-tooltip={reason ? label + " · " + reason : label}
      onClick={() => void run()}>{pending ? <span className="enhance-spin" aria-hidden="true" /> : <分析报告图标 />}</Button>
    {error && <span className="ce-error" role="alert">{error}</span>}
  </div>
}
