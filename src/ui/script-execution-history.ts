import type { Cell } from '../protocol/notebook-cells.js'
import type { EditorExecution } from './state/code-editor.js'

export interface ScriptExecution {
  run: EditorExecution
  cell: Cell
}

export function executionsForScript(runs: readonly EditorExecution[], cells: readonly Cell[], documentId: string): ScriptExecution[] {
  const byId = new Map(cells.map(cell => [cell.id, cell]))
  const rows: ScriptExecution[] = []
  for (const run of runs) {
    if (run.documentId !== documentId) continue
    const cell = byId.get(run.cellId)
    if (!cell || cell.who !== 'you' || cell.status === 'running' || cell.orphan ||
      !cell.languageKnown || cell.language !== run.language) continue
    rows.push({ run, cell })
  }
  return rows
}

export function previousMatchingRun(rows: readonly ScriptExecution[], index: number): ScriptExecution | undefined {
  const current = rows[index]
  if (!current || current.cell.interrupted) return
  const range = current.run.selection
  return rows.slice(index + 1).find(candidate => {
    const previous = candidate.run
    return !candidate.cell.interrupted && previous.cellId !== current.run.cellId &&
      previous.documentId === current.run.documentId && previous.language === current.run.language &&
      (range ? previous.selection?.from === range.from && previous.selection?.line === range.line : !previous.selection)
  })
}
