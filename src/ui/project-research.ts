import { 护住粘贴的艾特 } from '../files/mentions.js'
import type { Cell } from '../protocol/notebook-cells.js'
import { isKernelPlotOutput } from './kernel-plot-model.js'
import { t } from './i18n/index.js'

export const researchNoteLimit = 4096

export interface ResearchWorkspace {
  key: string
  path: string
}

export function researchWorkspace(workspace: string | undefined, remote?: { connectionId: string; cwd?: string }): ResearchWorkspace | undefined {
  const path = remote ? remote.cwd : workspace
  if (!path) return
  return { key: JSON.stringify([remote?.connectionId ?? null, path]), path }
}

export const researchNoteKey = (scope: ResearchWorkspace) => 'ecoai.research.note.v1.' + scope.key
export const sessionResearchNoteKey = (sessionId: string) => 'ecoai.research.session-note.v1.' + sessionId

/** Only derive lightweight hints from code. File contents and runtime output never enter the draft. */
export function researchExecutionHints(cells: readonly Cell[], labels: ReadonlyMap<string, string>): string {
  const lines: string[] = []
  let length = 0
  for (let index = cells.length - 1; index >= 0 && lines.length < 12; index--) {
    const cell = cells[index]!
    if (!cell.languageKnown || cell.orphan || cell.status === 'running') continue

    const code = cell.code.slice(0, 16_000)
    const files = Array.from(
      code.matchAll(/(["'])([^"'\r\n]{1,256}\.(?:csv|xlsx?|parquet|tsv|rds|tiff?|nc|gpkg|shp|pdf|png|svg))\1/gi),
      match => match[2]!.split(/[\\/]/).at(-1)!.slice(0, 64),
    )
    const calls = Array.from(code.matchAll(/\b([a-zA-Z][\w.]{0,40})\s*\(/g), match => match[1]!)
    const line = JSON.stringify({
      n: cell.n, language: cell.language, status: cell.interrupted ? 'interrupted' : cell.status,
      script: labels.get(cell.id)?.split(/[\\/]/).at(-1)?.slice(0, 80),
      fileHints: [...new Set(files)].slice(0, 4),
      callHints: [...new Set(calls)].slice(0, 6),
      plots: cell.outputs.filter(isKernelPlotOutput).length,
    }).replaceAll('<', '\\u003c')
    length += line.length + 1
    if (length > researchNoteLimit) break
    lines.push(line)
  }
  return lines.join('\n')
}

export function researchNoteDraft(text: string, kind: 'workspace' | 'session' = 'workspace'): string {
  const quotation = 护住粘贴的艾特(text).split(/\r?\n/).map(line => '> ' + line).join('\n')
  const heading = kind === 'session' ? t('历史分析记录，供当前会话核对。') : t('历史分析记录，供当前工作区核对。')
  return heading + '\n\n' + quotation
}
