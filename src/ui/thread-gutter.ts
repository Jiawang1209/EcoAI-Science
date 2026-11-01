import { useLayoutEffect, type RefObject } from 'react'

/** Mirror transcript padding and the platform's real scrollbar gutters, keeping composer overlays free of clipping. */
export function useThreadGutter(rootRef: RefObject<HTMLElement | null>, sessionId: string): void {
  useLayoutEffect(() => {
    const root = rootRef.current, scroll = root?.querySelector<HTMLElement>('.thread-scroll')
    const turns = scroll?.closest<HTMLElement>('.turns')
    if (!root || !scroll || !turns) return
    let active = true
    const number = (value: string) => Number.parseFloat(value) || 0
    const sync = () => {
      if (!active) return
      const style = getComputedStyle(scroll), padding = getComputedStyle(turns)
      const gutter = Math.max(0, scroll.offsetWidth - scroll.clientWidth - number(style.borderLeftWidth) - number(style.borderRightWidth)) / 2
      root.style.setProperty('--dawn-thread-inset-left', `${number(padding.paddingLeft) + gutter}px`)
      root.style.setProperty('--dawn-thread-inset-right', `${number(padding.paddingRight) + gutter}px`)
    }
    sync()
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(sync)
    for (const element of [root, turns, scroll]) observer?.observe(element)
    window.addEventListener('resize', sync)
    return () => {
      active = false
      observer?.disconnect()
      window.removeEventListener('resize', sync)
      root.style.removeProperty('--dawn-thread-inset-left')
      root.style.removeProperty('--dawn-thread-inset-right')
    }
  }, [rootRef, sessionId])
}
