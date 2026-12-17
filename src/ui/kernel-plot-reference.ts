import type { Cell } from '../protocol/notebook-cells.js'
import { t, tf } from './i18n/index.js'
import { collectKernelPlots, type KernelPlot } from './kernel-plot-model.js'
import type { KernelPlotQuote } from './state/selection-quotes.js'

export type PlotOutput = Pick<KernelPlot, 'outputId' | 'mediaType' | 'data'> & { cellId?: string | undefined }

export function findReferencedPlot(cells: readonly Cell[], output: PlotOutput): KernelPlot | undefined {
  const candidates = collectKernelPlots(cells).filter(plot => plot.outputId === output.outputId &&
    (output.cellId === undefined || output.cellId === plot.cellId))
  const plot = candidates.length === 1 ? candidates[0] : undefined
  return plot?.mediaType === output.mediaType && plot.data === output.data ? plot : undefined
}

export function createKernelPlotQuote(sessionId: string, plot: KernelPlot): KernelPlotQuote {
  const label = tf("执行 {0} · 图形 {1}", plot.n, plot.figureNumber)
  // IRkernel wraps base64 lines. Keep the original output intact for provenance and export.
  const data = plot.mediaType !== 'image/svg+xml' && plot.data.length <= 4 * 1024 * 1024
    ? plot.data.replace(/[\r\n]/g, '') : ''
  const image = plot.mediaType !== 'image/svg+xml' && /^[A-Za-z0-9+/]+=*$/.test(data)
    ? { mimeType: plot.mediaType, data } : undefined
  const code = plot.code ? JSON.stringify({ language: plot.language, executedCode: plot.code }).replaceAll('<', '\\u003c') : ''
  const text = [label, image ? '' : t("仅引用执行记录，未附图片"), code].filter(Boolean).join('\n').slice(0, 20000)
  return {
    id: crypto.randomUUID(), text,
    source: { kind: 'plot', label, sessionId, cellId: plot.cellId, outputId: plot.outputId },
    image,
  }
}
