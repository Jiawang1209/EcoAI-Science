import type { KernelState } from '../protocol/index.js'
import type { Cell } from '../protocol/notebook-cells.js'
import { isEditDiscussion, requestsScriptChange, type ScriptEditRequest } from './code-editor-ai.js'
import type { CodeDocument, CodeSelection } from './state/code-editor.js'
import { isKernelPlotOutput } from './kernel-plot-model.js'

export type PlotRedrawSource = {
  cellId: string
  outputId: string
  kernelInstanceId: string
}

export function mentionsRecentPlot(text: string): boolean {
  return !text.includes('<!-- dawn-') && /刚才那张图|上一张图|刚才的图|\b(?:last|previous) (?:plot|figure|chart)\b/i.test(text)
}

export function requestsPlotEdit(text: string): boolean {
  if (isEditDiscussion(text)) return false
  const instruction = text.trim().replace(/^(?:(?:请|帮我|麻烦)\s*)+/, '')
  return requestsScriptChange(text)
    || /^(?:把|将|给|为|在)[^，。\n]{1,80}(?:换成|换为|设为|设置为|调成|移到|去掉|增加|添加|加上|删除|调大|调小)/.test(instruction)
    || /^(?:重绘|改颜色|改字体|换成|换个|改下|调大|调小|去掉|增加|设置为|(?:please\s+)?(?:redraw|replot|make|add|set)\b)/i.test(instruction)
}

export function plotRedrawSource(cell: Cell, outputId: string): PlotRedrawSource | undefined {
  if (cell.status !== 'ok' || cell.interrupted || !cell.languageKnown) return
  const plots = cell.outputs.filter(isKernelPlotOutput)
  const output = plots.length === 1 ? plots[0] : undefined
  if (output?.id === outputId) return { cellId: cell.id, outputId, kernelInstanceId: output.kernelInstanceId }
}

export function hasCurrentRedrawSource(source: PlotRedrawSource, language: string, cells: readonly Cell[], kernels: readonly KernelState[] | undefined): boolean {
  const latest = cells.findLast(cell => cell.languageKnown && cell.language === language)
  const kernel = kernels?.find(item => item.language === language)
  return latest?.id === source.cellId && plotRedrawSource(latest, source.outputId)?.kernelInstanceId === source.kernelInstanceId &&
    kernel?.state === 'idle' && kernel.kernelInstanceId === source.kernelInstanceId
}

/** Replay only calls with unchanged data names and literal styling arguments. */
export function plotStyleSignature(code: string, language: string): string | undefined {
  if (code.length > 2000) return
  const call = language === 'R'
    ? /^(plot)\(([^()\r\n]+)\)$/.exec(code.trim())
    : language === 'python' ? /^plt\.(plot|scatter)\(([^()\r\n]+)\)(?:[ \t]*\r?\nplt\.show\(\))?$/.exec(code.trim()) : undefined
  if (!call) return
  const method = call[1]!
  const styles = language === 'R'
    ? /^(col|main|xlab|ylab|type|pch|lwd|lty|cex)$/
    : method === 'scatter' ? /^(color|label|s|alpha|marker|edgecolors|linewidths)$/
      : /^(color|label|linewidth|linestyle|marker|markersize|alpha)$/
  const inputs: string[] = []
  const named = new Set<string>()
  for (const argument of call[2]!.split(',')) {
    const value = argument.trim()
    const variable = language === 'R' ? /^(?:[A-Za-z]|\.(?![\d]))[\w.]*$/ : /^[A-Za-z][\w]*$/
    if (!named.size && inputs.length < 2 && variable.test(value)) {
      inputs.push(value)
      continue
    }
    const style = /^(\w+)\s*=\s*(?:\d{1,3}(?:\.\d{1,5})?|"[^"\\\r\n]*"|'[^'\\\r\n]*')$/.exec(value)?.[1]
    if (!style || !styles.test(style) || named.has(style)) return
    named.add(style)
  }
  if (inputs.length < (method === 'scatter' ? 2 : 1)) return
  return JSON.stringify([method, ...inputs])
}

export function canReplayPlot(request: ScriptEditRequest, code: string): boolean {
  if (!request.redraw) return false
  const signature = plotStyleSignature(request.selection.text, request.language)
  return !!signature && signature === plotStyleSignature(code, request.language)
}

export function appliedPlotSelection(doc: CodeDocument, request: ScriptEditRequest, code: string): CodeSelection | undefined {
  if (!canReplayPlot(request, code) || doc.lastRun?.cellId !== request.redraw?.cellId) return
  const logical = (value: string) => value.replace(/\r\n/g, '\n')
  const { from, to } = request.selection
  const [before, after] = [logical(request.baseline), logical(doc.text)]
  const suffix = before.slice(to)
  const end = after.length - suffix.length
  if (end <= from || !after.startsWith(before.slice(0, from)) || !after.endsWith(suffix)) return
  const text = after.slice(from, end)
  return canReplayPlot(request, text) ? { from, to: end, text } : undefined
}
