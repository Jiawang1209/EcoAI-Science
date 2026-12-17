import { describe, expect, it, vi } from 'vitest'
import type { Cell } from '../../src/protocol/notebook-cells.js'
import { appliedPlotSelection, canReplayPlot, hasCurrentRedrawSource, mentionsRecentPlot, plotRedrawSource, plotStyleSignature, requestsPlotEdit } from '../../src/ui/plot-redraw.js'
import { createKernelPlotQuote } from '../../src/ui/kernel-plot-reference.js'
import { collectKernelPlots } from '../../src/ui/kernel-plot-model.js'
import { createCodeEditorStore, type EditorScope } from '../../src/ui/state/code-editor.js'

const baseline = 'keep <- TRUE\r\nplot(x, y, col="blue")\r\n# Keep the tail'
const before = 'plot(x, y, col="blue")'
const after = 'plot(x, y, col="red")'
const scope: EditorScope = { key: 'scope', owner: { sessionId: 'session' }, sessionId: 'session', kind: 'native', label: 'Local' }
const figure: Cell['outputs'][number] = {
  id: 'figure', type: 'kernelOutput', kernelInstanceId: 'kernel', kernelRevision: 1,
  output: { kind: 'display', mediaType: 'image/png', data: 'YWJj', bytes: 3, alsoAvailable: [] },
}
const cell: Cell = { id: 'run', n: 1, who: 'you', language: 'R', languageKnown: true, status: 'ok', code: before, outputs: [figure] }

describe('source-bound redraw', () => {
  it('distinguishes questions from edit instructions and identifies an explicit recent-figure mention', () => {
    expect(requestsPlotEdit('把刚才那张图的颜色换成红色')).toBe(true)
    expect(requestsPlotEdit('Please redraw the previous chart')).toBe(true)
    expect(requestsPlotEdit('怎么重绘这张图？')).toBe(false)
    expect(requestsPlotEdit('Explain the last figure without changing the script')).toBe(false)
    expect(mentionsRecentPlot('解释上一张图')).toBe(true)
    expect(mentionsRecentPlot('Edit this script')).toBe(false)
  })

  it('compares style edits using exact data order and plotting method', () => {
    expect(plotStyleSignature(before, 'R')).toBe(plotStyleSignature(after, 'R'))
    expect(plotStyleSignature(after, 'R')).not.toBe(plotStyleSignature('plot(y, x, col="red")', 'R'))
    expect(plotStyleSignature('plt.scatter(x, y, color="red")', 'python')).not.toBe(plotStyleSignature('plt.plot(x, y, color="red")', 'python'))
    expect(plotStyleSignature('plot(x, y, col=update())', 'R')).toBeUndefined()
    expect(plotStyleSignature('plt.plot(x, y, color="red")\nplt.show()\nnext_step()', 'python')).toBeUndefined()
    expect(plotStyleSignature('plt.plot(x, y, color="red", color="blue")', 'python')).toBeUndefined()
  })

  it('requires a unique plot in the latest completed cell of its live kernel', () => {
    const source = plotRedrawSource(cell, figure.id)!
    const kernels = [{ language: 'R' as const, state: 'idle' as const, kernelInstanceId: 'kernel' }]
    expect(hasCurrentRedrawSource(source, 'R', [cell], kernels)).toBe(true)
    expect(hasCurrentRedrawSource(source, 'R', [cell, { ...cell, id: 'later', language: 'python' }], kernels)).toBe(true)
    expect(hasCurrentRedrawSource(source, 'R', [cell, { ...cell, id: 'later', outputs: [] }], kernels)).toBe(false)
    expect(hasCurrentRedrawSource(source, 'R', [cell], [{ ...kernels[0]!, kernelInstanceId: 'new' }])).toBe(false)
    expect(hasCurrentRedrawSource(source, 'R', [cell], [{ ...kernels[0]!, state: 'busy' }])).toBe(false)
    expect(plotRedrawSource({ ...cell, outputs: [figure, { ...figure, id: 'ambiguous' }] }, figure.id)).toBeUndefined()
    expect(plotRedrawSource({ ...cell, interrupted: true }, figure.id)).toBeUndefined()
  })

  it('ties the request to the executed range and rejects changed drafts or another session', async () => {
    const store = createCodeEditorStore({ read: vi.fn(), save: vi.fn(), run: vi.fn(async () => ({ cellId: 'run' })) })
    const id = store.openSource(scope, 'original', baseline, 'R')
    const from = 'keep <- TRUE\n'.length
    await store.run(id, { from, to: from + before.length, text: before })
    const other = store.openSource(scope, 'unrelated', 'other <- TRUE', 'R')
    const quote = createKernelPlotQuote(scope.sessionId!, collectKernelPlots([cell])[0]!)
    expect(store.preparePlotEdit({ ...scope, sessionId: 'wrong session' }, cell, quote, 'Redraw')).toBeUndefined()
    expect(store.preparePlotEdit(scope, cell, quote, 'Redraw')).toContain('dawn-script-edit')
    const request = store.$editRequests.get()[0]!
    expect(request.documentId).toBe(id)
    expect(store.current(scope.key)?.id).toBe(other)
    expect(canReplayPlot(request, after)).toBe(true)
    expect(canReplayPlot(request, 'plot(x, another_input, col="red")')).toBe(false)
    const live = store.$documents.get()[id]!
    const applied = { ...live, text: baseline.replace(before, after) }
    expect(appliedPlotSelection(applied, request, after)).toEqual({ from, to: from + after.length, text: after })
    expect(appliedPlotSelection({ ...applied, text: applied.text + ' changed' }, request, after)).toBeUndefined()
    store.edit(id, baseline.replace(before, 'plot(x)'))
    expect(store.preparePlotEdit(scope, cell, quote, 'Redraw')).toBeUndefined()
  })
})
