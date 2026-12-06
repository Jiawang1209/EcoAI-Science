import { expect, type Page, type TestInfo } from '@playwright/test'
import { writeFileSync } from 'node:fs'

/** Passive observation only: never consumes, changes or replays an input event. */
export async function observeTerminalSearchKeys(page: Page, info: TestInfo) {
  await expect(page.locator('.terminal-find')).toBeVisible()
  await page.evaluate(() => {
    const bar = document.querySelector('.terminal-find')
    if (!bar) throw new Error('Open the original search bar before observing keys')
    const records: unknown[] = [], frames = new Set<number>()
    let active = true
    const element = (target: EventTarget | null) => target instanceof Element
      ? { tag: target.tagName, className: target.getAttribute('class'), label: target.getAttribute('aria-label') }
      : null
    const record = (event: Event, phase: string) => {
      if (!active) return
      const key = event as KeyboardEvent, composition = event as CompositionEvent
      records.push({ phase, type: event.type, at: performance.now(), key: key.key, code: key.code,
        keyCode: key.keyCode, isComposing: key.isComposing, isTrusted: event.isTrusted,
        defaultPrevented: event.defaultPrevented, target: element(event.target), activeElement: element(document.activeElement),
        compositionData: composition.data, searchPresent: Boolean(document.querySelector('.terminal-find')),
        selectionToolbars: document.querySelectorAll('.selection-actions').length,
        retainedBarIsCurrent: document.querySelector('.terminal-find') === bar,
        targetConnected: event.target instanceof Node ? event.target.isConnected : null,
        cancelBubble: event.cancelBubble,
        query: document.querySelector<HTMLInputElement>('.terminal-find input')?.value })
    }
    const capture = (event: Event) => {
      const target = event.target
      if (!(target instanceof Element) || !target.closest('.terminal-find, .xterm-helper-textarea')) return
      record(event, 'document-capture')
      if (event.type === 'keydown') {
        queueMicrotask(() => record(event, 'capture-microtask'))
        const id = requestAnimationFrame(() => { frames.delete(id); record(event, 'next-frame') })
        frames.add(id)
      }
    }
    const bubble = (event: Event) => record(event, 'search-bar-bubble')
    const types = ['keydown', 'keyup', 'compositionstart', 'compositionupdate', 'compositionend', 'input', 'focusin', 'focusout']
    for (const type of types) {
      document.addEventListener(type, capture, { capture: true, passive: true })
      bar.addEventListener(type, bubble, { passive: true })
    }
    ;(window as any).__terminalSearchKeyProbe = () => {
      active = false
      for (const type of types) { document.removeEventListener(type, capture, true); bar.removeEventListener(type, bubble) }
      const cancelledFrames = frames.size
      for (const id of frames) cancelAnimationFrame(id)
      frames.clear()
      return { records, listenersRemoved: true, cancelledFrames, originalChineseQueryAndSingleEscapeRetained: true }
    }
  })
  return async () => {
    const result = await page.evaluate(() => {
      const stop = (window as any).__terminalSearchKeyProbe
      if (!stop) throw new Error('The passive search observer is missing')
      const result = stop(); delete (window as any).__terminalSearchKeyProbe
      return result
    })
    writeFileSync(info.outputPath('terminal-search-key-events.json'), JSON.stringify(result, null, 2) + '\n')
  }
}
