import { useState } from "react"
import { 分析报告图标 } from "./icons.js"
import { Button } from "./primitives.js"
import { t } from "./i18n/index.js"

export function PublishAnalysis(props: { unavailable: string } | {
  disabled: boolean
  stale: boolean
  generate: () => Promise<void>
}) {
  if ("unavailable" in props) {
    const label = t("生成报告")
    return <div className="files-publish">
      <Button variant="ghost" size="icon" aria-disabled="true" aria-label={label} aria-description={props.unavailable}
        data-tooltip={label + " · " + props.unavailable}><分析报告图标 /></Button>
    </div>
  }
  return <AvailableReport {...props} />
}

function AvailableReport({disabled, stale, generate}: {
  disabled: boolean
  stale: boolean
  generate: () => Promise<void>
}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const description = stale ? t("请先更新受影响的分析步骤") : t("用当前模型综合分析摘要和结果表，更新报告与 README。内容未变时复用已有报告。")
  const blocked = pending || disabled || stale
  const label = t("生成报告")
  const hint = pending ? t("正在生成报告…") : stale ? label + " · " + t("步骤待更新") : label
  return <div className="files-publish">
    <Button type="button" variant="ghost" size="icon" aria-busy={pending} aria-disabled={blocked} aria-label={label}
      aria-description={description} data-tooltip={hint}
      onClick={async () => {
        if (blocked) return
        setPending(true)
        setError("")
        try { await generate() }
        catch (e) { setError(e instanceof Error ? e.message : String(e)) }
        finally { setPending(false) }
      }}>{pending ? <span className="enhance-spin" aria-hidden="true" /> : <分析报告图标 />}</Button>
    {error && <span className="ce-error" role="alert">{error}</span>}
  </div>
}
