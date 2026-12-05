import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { 没说话, type TranscriptItem } from '../protocol/index.js'

type Expansion = { keys: Map<string, string>; opened: ReadonlySet<string>; toggle: (key: string) => void }
const ThinkingExpansion = createContext<Expansion | undefined>(undefined)

/** The host absorbs thought-only rows into new IDs between tool calls. Keep UI
 * expansion on the logical response: user turn + preceding spoken responses.
 * The keyed scope owns this state, so another conversation starts collapsed. */
export function ThinkingExpansionScope({ items, children }: { items: readonly TranscriptItem[]; children: ReactNode }) {
  const [opened, setOpened] = useState<ReadonlySet<string>>(() => new Set())
  const keys = useMemo(() => {
    const result = new Map<string, string>()
    let user = '', response = 0
    for (const item of items) {
      if (item.type !== 'turn') continue
      if (item.who === 'user') { user = item.id; response = 0; continue }
      if (item.thinking) result.set(item.id, JSON.stringify([user, response]))
      if (!没说话(item)) response++
    }
    return result
  }, [items])
  return <ThinkingExpansion.Provider value={{ keys, opened, toggle: key => setOpened(previous => {
    const next = new Set(previous)
    if (next.has(key)) next.delete(key); else next.add(key)
    return next
  }) }}>{children}</ThinkingExpansion.Provider>
}

export function useThinkingExpansion(turnId?: string) {
  const scope = useContext(ThinkingExpansion)
  const [local, setLocal] = useState(false)
  const key = turnId === undefined ? undefined : scope?.keys.get(turnId)
  return key !== undefined && scope
    ? [scope.opened.has(key), () => scope.toggle(key)] as const
    : [local, () => setLocal(previous => !previous)] as const
}
