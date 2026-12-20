import { useState } from "react"
import { 文本文件图标 } from "./icons.js"
import { Button } from "./primitives.js"
import { t } from "./i18n/index.js"

export function PublishAnalysis({disabled, stale, generate}: {
  disabled: boolean
  stale: boolean
  generate: () => Promise<void>
}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const description = stale ? t("请先更新受影响的分析步骤") : t("用当前模型综合分析摘要和结果表，更新报告与 README。内容未变时复用已有报告。")
  return <div className="files-publish">
    <Button type="button" variant="ghost" size="sm" aria-busy={pending} disabled={pending || disabled || stale}
      aria-description={description} data-tooltip={description}
      onClick={async () => {
        setPending(true)
        setError("")
        try { await generate() }
        catch (e) { setError(e instanceof Error ? e.message : String(e)) }
        finally { setPending(false) }
      }}><文本文件图标 />{pending ? t("正在生成报告…") : stale ? t("步骤待更新") : t("生成报告")}</Button>
    {error && <span className="ce-error" role="alert">{error}</span>}
  </div>
}
