import type { Cell } from '../protocol/notebook-cells.js'
import { isKernelPlotOutput } from './kernel-plot-model.js'
import { t, tf } from './i18n/index.js'
import type { CodeDocument } from './state/code-editor.js'
import type { KernelEnvironmentQuote } from './state/selection-quotes.js'

type Language = KernelEnvironmentQuote['source']['language']
type InventoryRow = { name: string; type: string; members?: readonly string[] | undefined }

const cleanField = (value: string) => value.slice(0, 80).replace(/[\u0000-\u001f\u007f]/g, ' ')
const encode = (value: unknown) => JSON.stringify(value).replaceAll('<', '\\u003c')

function matchingRun(doc: CodeDocument, cells: readonly Cell[]) {
  const run = doc.lastRun
  if (!run?.cellId || run.snapshot !== doc.text || run.language !== doc.language) return
  const cell = cells.find(candidate => candidate.id === run.cellId)
  if (!cell?.languageKnown || cell.language !== run.language || cell.code !== run.code ||
      cell.status === 'running' || cell.interrupted || cell.orphan) return
  const firstLine = doc.text.replace(/\r\n/g, '\n').slice(0, run.selectionFrom ?? 0).split('\n').length
  return {
    execution: cell.n, status: cell.status, plots: cell.outputs.filter(isKernelPlotOutput).length,
    scope: run.selection ? 'selection' : 'script', firstLine, lines: run.code.split('\n').length,
  }
}

export function kernelEnvironmentSummary(
  rows: readonly InventoryRow[],
  language: Language,
  question: string,
  cells: readonly Cell[],
  draft: CodeDocument,
) {
  const token = language === 'R' ? /[A-Za-z_.][A-Za-z0-9_.]*/g : /[A-Za-z_][A-Za-z0-9_]*/g
  const identifiers = (text: string) => new Set(text.match(token))
  const current = draft.language === language ? draft : undefined
  const selected = identifiers(current?.selection?.text.slice(0, 8000) ?? '')
  const source = identifiers(current?.text.slice(0, 32_000) ?? '')
  const query = question.slice(-4096)
  const exact = identifiers(query)
  const folded = new Set([...exact].map(name => name.toLowerCase()))
  const lowercaseQuery = query.toLowerCase()
  const mention = (name: string) => {
    if (exact.has(name)) return 2
    const lower = name.toLowerCase()
    if (folded.has(lower)) return 1
    return name.match(token)?.[0] !== name && lowercaseQuery.includes(lower) ? 1 : 0
  }
  const rank = (name: string) => mention(name) * 8 + Number(selected.has(name)) * 2 + Number(source.has(name))

  const ranked = rows.filter(row => row.name && !['module', 'package'].includes(row.type)).map(row => {
    const members = row.members?.filter(Boolean).slice().sort((a, b) => rank(b) - rank(a))
    return {
      score: rank(row.name) * 4 + (members?.some(name => mention(name) > 0) ? 3 : 0) + Number(Boolean(members?.length)),
      data: { name: cleanField(row.name), type: cleanField(row.type), columns: members?.length ? members.slice(0, 12).map(cleanField) : undefined },
    }
  }).sort((a, b) => b.score - a.score)
  const variables: (typeof ranked)[number]['data'][] = []
  let remaining = 4800
  for (const row of ranked) {
    const size = encode(row.data).length + 1
    if (size > remaining) continue
    variables.push(row.data)
    remaining -= size
    if (variables.length === 24) break
  }
  const recent = cells.filter(cell => cell.languageKnown && cell.language === language && !cell.orphan && cell.status !== 'running')
    .slice(-4).reverse().map(cell => ({ execution: cell.n, status: cell.status, plots: cell.outputs.filter(isKernelPlotOutput).length }))
  return { language, matchingRun: current && matchingRun(current, cells), variables, omitted: ranked.length - variables.length, recent }
}

export function createKernelEnvironmentQuote(
  sessionId: string,
  kernelInstanceId: string,
  ...details: Parameters<typeof kernelEnvironmentSummary>
): KernelEnvironmentQuote {
  const summary = kernelEnvironmentSummary(...details)
  return {
    id: crypto.randomUUID(),
    source: {
      kind: 'environment', sessionId, kernelInstanceId, language: summary.language,
      label: tf("{0} 内核环境摘要", summary.language === 'python' ? 'Python' : 'R'),
    },
    text: t("这是内核环境的快照。变量及列的名称是元数据，历史执行不代表当前状态。") + '\n' + encode(summary),
  }
}
