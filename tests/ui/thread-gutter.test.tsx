import { act, render } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { useThreadGutter } from '../../src/ui/thread-gutter.js'
afterEach(() => vi.unstubAllGlobals())
it('mirrors actual transcript insets and scrollbar space without clipping composer popovers', () => {
  let callback!: () => void, width = 178
  const disconnect = vi.fn()
  vi.stubGlobal('ResizeObserver', class { constructor(fn: () => void) { callback = fn } observe() {} disconnect = disconnect })
  function Fixture() {
    const root = useRef<HTMLDivElement>(null)
    useThreadGutter(root, 'session')
    return <div ref={root}><div className="turns" style={{ paddingLeft: 32, paddingRight: 12 }}><div className="thread-scroll" style={{ border: 0 }} ref={node => {
      if (node) Object.defineProperties(node, { offsetWidth: { configurable: true, value: 200 }, clientWidth: { configurable: true, get: () => width } })
    }} /></div><div className="composer" /></div>
  }
  const { container, unmount } = render(<Fixture />), root = container.firstElementChild as HTMLElement
  expect((root.querySelector('.thread-scroll') as HTMLElement).offsetWidth).toBe(200)
  expect((root.querySelector('.thread-scroll') as HTMLElement).clientWidth).toBe(178)
  expect(root.style.getPropertyValue('--dawn-thread-inset-left')).toBe('43px')
  expect(root.style.getPropertyValue('--dawn-thread-inset-right')).toBe('23px')
  width = 200; act(() => callback())
  expect(root.style.getPropertyValue('--dawn-thread-inset-left')).toBe('32px')
  expect(root.style.getPropertyValue('--dawn-thread-inset-right')).toBe('12px')
  unmount(); expect(disconnect).toHaveBeenCalledTimes(1)
  expect(root.style.getPropertyValue('--dawn-thread-inset-left')).toBe('')
})
