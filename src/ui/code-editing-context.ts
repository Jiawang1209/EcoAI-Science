import { createContext, useMemo, useRef, type ContextType } from 'react'

/** Entry points are provided only to the owning conversation/file surface. */
export const CodeEditingContext = createContext<{
  openCode: (source: { code: string; language: string; source: string }) => void
  openFile: (path: string) => void
} | undefined>(undefined)

type CodeEditingActions = NonNullable<ContextType<typeof CodeEditingContext>>
/** Refresh handlers without invalidating memoized code-block consumers. A facade
 * belongs to one scope, so delayed actions cannot target the next conversation. */
export function useStableCodeEditing(actions: CodeEditingActions | undefined, scopeKey: string | undefined): CodeEditingActions | undefined {
  const current = useRef({actions,scopeKey})
  current.current = {actions,scopeKey}
  const stable = useMemo<CodeEditingActions>(() => ({
    openCode: source => { if (current.current.scopeKey === scopeKey) current.current.actions?.openCode(source) },
    openFile: path => { if (current.current.scopeKey === scopeKey) current.current.actions?.openFile(path) },
  }), [scopeKey])
  return actions ? stable : undefined
}
