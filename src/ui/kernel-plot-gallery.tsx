import { useStore } from '@nanostores/react'
import { useEffect, useMemo, useState } from 'react'
import { CodeLines } from './code-lines.js'
import { Button } from './primitives.js'
import { KernelPlotImage } from './kernel-plot-image.js'
import { collectKernelPlots } from './kernel-plot-model.js'
import { t, tf, $lang } from './i18n/index.js'
import type { Cell } from '../protocol/notebook-cells.js'

/** Mount with key={scopeKey} to isolate selection and open dialogs between conversations. */
export function KernelPlotGallery({ cells, resultPanel = false, onLocate }: {
  cells: readonly Cell[]
  resultPanel?: boolean
  onLocate?: (cell: Cell & { language: 'python' | 'R' }) => void
}) {
  useStore($lang)
  const plots = useMemo(() => collectKernelPlots(cells), [cells])
  // null follows the live tail. An explicitly selected older identity stays pinned as output streams in.
  const [selected, setSelected] = useState<string | null>(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [comparisonId, setComparisonId] = useState<string>()
  const comparison = comparisonId ? plots.find(item => item.id === comparisonId) : undefined
  useEffect(() => {
    if (comparisonId && !comparison) setComparisonId(undefined)
  }, [comparisonId, comparison])
  const pinned = selected === null ? -1 : plots.findIndex(plot => plot.id === selected)
  const index = pinned < 0 ? plots.length - 1 : pinned
  const plot = plots[index]
  if (!plot) return null
  const select = (next: number) => {
    const item = plots[next]
    if (item) setSelected(next === plots.length - 1 ? null : item.id)
  }
  const source = onLocate && cells.find(cell => cell.id === plot.cellId)
  const language = source?.language
  const locate = source && source.languageKnown && source.code.trim() && (language === 'R' || language === 'python')
    ? () => onLocate({ ...source, language }) : undefined
  const caption = (item: typeof plots[number]) => tf("会话图形 · 执行 {0} · {1}", item.n, item.language ?? t("语言未记录"))
  const paired = comparison && comparison.id !== plot.id ? comparison : undefined
  const navigation = <>
    <Button size="sm" variant="ghost" aria-keyshortcuts="ArrowLeft" disabled={index === 0} onClick={() => select(index - 1)}>{t("上一张图")}</Button>
    <span className="kernel-plot-count" aria-live="polite">{index + 1} / {plots.length}</span>
    <Button size="sm" variant="ghost" aria-keyshortcuts="ArrowRight" disabled={index === plots.length - 1} onClick={() => select(index + 1)}>{t("下一张图")}</Button>
  </>
  return <section className="kernel-plot-gallery" aria-label={t("会话图形历史")}>
    <header>
      <span>{caption(plot)}</span>
      {paired && <span className="kernel-plot-actions">{navigation}</span>}
      <Button size="sm" variant="ghost" aria-expanded={historyOpen} onClick={() => setHistoryOpen(value => !value)}>{t("图形列表")}</Button>
    </header>
    <div className={paired ? 'kernel-plot-pair' : undefined}>
      <div>
        {paired && <span>{tf("当前图 · 执行 {0}", plot.n)}</span>}
        <KernelPlotImage menuOnlyAttachment={resultPanel} mediaType={plot.mediaType} data={plot.data}
          imageId={plot.id} outputId={plot.outputId} cellId={plot.cellId} caption={caption(plot)}
          navigation={navigation} onBrowse={plots.length > 1 ? delta => select(index + delta) : undefined} hideInlineNavigation={!!paired} />
      </div>
      {paired && <div>
        <span>{tf("对照图 · 执行 {0}", paired.n)}</span>
        <KernelPlotImage menuOnlyAttachment={resultPanel} mediaType={paired.mediaType} data={paired.data}
          imageId={paired.id} outputId={paired.outputId} cellId={paired.cellId} caption={caption(paired)} />
      </div>}
    </div>
    {historyOpen ? <select className="control" aria-label={t("选择历史图形")} value={plot.id} onChange={event => select(plots.findIndex(plot => plot.id === event.target.value))}>
      {plots.map((plot, index) => <option key={plot.id} value={plot.id}>{tf("图形 {0} · 执行 {1} · {2}", index + 1, plot.n, plot.language ?? t("语言未记录"))}</option>)}
    </select> : null}
    {locate || plots.length > 1 ? <div className="kernel-plot-actions">
      {locate && <Button size="sm" variant="ghost" onClick={locate}>{t("定位绘图片段")}</Button>}
      {plots.length > 1 && <Button size="sm" variant="ghost" aria-pressed={!!comparison} onClick={() => setComparisonId(comparison ? undefined : plot.id)}>
        {comparison ? t("结束图形对照") : t("固定此图以对照")}
      </Button>}
    </div> : null}
    {plot.code ? <details className="kernel-plot-code"><summary>{t("查看绘图代码")}</summary><pre data-wrap="true"><code><CodeLines text={plot.code} /></code></pre></details> : null}
  </section>
}
