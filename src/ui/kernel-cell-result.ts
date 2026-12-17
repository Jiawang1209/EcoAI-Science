import type { Cell } from '../protocol/notebook-cells.js'

/** The RPC may finish just before its transcript update reaches the renderer. */
export async function waitForFinishedCell(cells: () => readonly Cell[], id: string, signal?: AbortSignal) {
  const deadline = Date.now() + 15_000
  while (!signal?.aborted && Date.now() < deadline) {
    const cell = cells().find(item => item.id === id && item.status !== 'running')
    if (cell) return cell
    await new Promise<void>(resolve => setTimeout(resolve, 75))
  }
  signal?.throwIfAborted()
}
