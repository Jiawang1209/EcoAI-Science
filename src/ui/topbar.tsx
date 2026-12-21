import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'

/** Delegated hints preserve the header's flex layout and portal out of scrolling tabs. */
export function Topbar({ children, active = true }: { children: ReactNode; active?: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  return <div ref={root} className="topbar">
    {children}
    <ButtonHintLayer root={root} active={active} />
  </div>
}

export function ButtonHintLayer({ root, active = true, scope }: { scope?: string; root: RefObject<HTMLElement | null>; active?: boolean }) {
  const tip = useRef<HTMLSpanElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const anchor = useRef<HTMLElement | undefined>(undefined)
  const id = useId()
  const [owner, setOwner] = useState<HTMLElement>()
  const [position, setPosition] = useState({ left: 8, top: 0 })
  const cancel = useCallback(() => { clearTimeout(timer.current); timer.current = undefined }, [])
  const hide = useCallback(() => {
    cancel()
    anchor.current = undefined
    setOwner(undefined)
  }, [cancel])
  const target = useCallback((node: EventTarget | null) => {
    const button = node instanceof Element ? node.closest<HTMLElement>('button[data-tooltip], [data-hint-anchor][data-tooltip]') : null
    return button && root.current?.contains(button) && !button.matches(":disabled") && button.getAttribute('data-tooltip')?.trim() ? button : undefined
  }, [root])
  const show = useCallback((button: HTMLElement) => {
    cancel()
    if (!active || !button.isConnected || target(button) !== button) { hide(); return }
    anchor.current = button
    setOwner(button)
  }, [active, cancel, hide, target])
  useEffect(() => {
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') hide() }
    const scroll = (event: Event) => {
      // Streaming replies scroll the transcript while the queue controls stay in place.
      const button = anchor.current
      if (button && (event.target === document || (event.target instanceof Node && event.target.contains(button)))) hide()
    }
    document.addEventListener('keydown', escape)
    document.addEventListener('scroll', scroll, true)
    window.addEventListener('resize', hide)
    return () => {
      cancel()
      document.removeEventListener('keydown', escape)
      document.removeEventListener('scroll', scroll, true)
      window.removeEventListener('resize', hide)
    }
  }, [cancel, hide])
  useEffect(() => { if (!active) hide() }, [active, hide])
  useLayoutEffect(() => {
    const container = root.current
    if (!owner || !active || !tip.current || !container) return
    const panel = scope === 'files-view' ? root.current?.getBoundingClientRect() : undefined
    // Measure after wrapping long project paths so the hint stays inside the file dock.
    if (panel) tip.current.style.maxWidth = `${Math.floor(Math.min(panel.width, window.innerWidth)) - 16}px`
    const button = owner.getBoundingClientRect(), box = tip.current.getBoundingClientRect()
    const fits = panel && panel.width >= box.width + 16
    const left = fits ? Math.max(8, panel.left + 8) : 8
    const right = fits ? Math.min(panel.right, window.innerWidth) : window.innerWidth
    setPosition({
      left: Math.max(left, Math.min(button.left + button.width / 2 - box.width / 2, right - box.width - 8)),
      top: Math.max(8, button.bottom + 6 + box.height <= window.innerHeight - 8 ? button.bottom + 6 : button.top - box.height - 6),
    })
    const descriptions = owner.getAttribute('aria-describedby')?.split(/\s+/).filter(Boolean) ?? []
    owner.setAttribute('aria-describedby', [...descriptions, id].join(' '))
    // A message can leave the queue before the pointer leaves its button.
    const label = owner.getAttribute('data-tooltip')
    const observer = new MutationObserver(() => {
      if (target(owner) !== owner || owner.getAttribute('data-tooltip') !== label) hide()
    })
    observer.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'data-tooltip'] })
    return () => {
      observer.disconnect()
      const remaining = owner.getAttribute('aria-describedby')?.split(/\s+/).filter(value => value && value !== id) ?? []
      if (remaining.length) owner.setAttribute('aria-describedby', remaining.join(' '))
      else owner.removeAttribute('aria-describedby')
    }
  }, [owner, active, id, root, target, hide, scope])
  // Native delegation also sees controls rendered here through a React portal.
  useEffect(() => {
    const header = root.current
    if (!header || !active) return
    const over = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      const button = target(event.target)
      if (button && button === target(event.relatedTarget)) return
      hide()
      if (button) {
        anchor.current = button
        timer.current = setTimeout(() => show(button), 250)
      }
    }
    const out = (event: PointerEvent) => { if (target(event.target) !== target(event.relatedTarget)) hide() }
    const focus = (event: FocusEvent) => { const button = target(event.target); if (button) show(button); else hide() }
    header.addEventListener('pointerover', over)
    header.addEventListener('pointerout', out)
    header.addEventListener('focus', focus, true)
    header.addEventListener('blur', hide, true)
    header.addEventListener('click', hide, true)
    header.addEventListener('contextmenu', hide, true)
    header.addEventListener('pointerdown', hide, true)
    return () => {
      cancel()
      header.removeEventListener('pointerover', over)
      header.removeEventListener('pointerout', out)
      header.removeEventListener('focus', focus, true)
      header.removeEventListener('blur', hide, true)
      header.removeEventListener('click', hide, true)
      header.removeEventListener('contextmenu', hide, true)
      header.removeEventListener('pointerdown', hide, true)
    }
  }, [active, cancel, hide, root, show, target])
  return active && owner ? createPortal(
    <span ref={tip} id={id} role="tooltip" data-scope={scope} className="topbar-tooltip" style={position}>{owner.getAttribute('data-tooltip')}</span>,
    document.body,
  ) : null
}
