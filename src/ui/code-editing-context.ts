import { atom, type ReadableAtom } from 'nanostores'
import { createContext, useMemo, useRef, type ContextType } from 'react'

export const noScriptEdits = atom<unknown>(undefined)

/** Entry points are provided only to the owning conversation/file surface. */
export const CodeEditingContext = createContext<{
  openCode: (source: { code: string; language: string; source: string }) => void
  openFile: (path: string) => void
  runReplyCode?: ((language: "python" | "R", code: string) => Promise<string | undefined>) | undefined
  editReply?: (replyId: string) => { status: 'pending' | 'applied' | 'expired'; requestId?: string } | undefined
  reviewCode?: (source: { requestId: string; code: string; language: string }) => void
  returnToScript?: (requestId: string) => void
  editStatus?: ReadableAtom<unknown> | undefined
} | undefined>(undefined)

type CodeEditingActions = NonNullable<ContextType<typeof CodeEditingContext>>
/** Refresh handlers without invalidating memoized code-block consumers. A facade
 * belongs to one scope, so delayed actions cannot target the next conversation. */
export function useStableCodeEditing(actions: CodeEditingActions | undefined, scopeKey: string | undefined): CodeEditingActions | undefined {
  const current = useRef({actions,scopeKey})
  current.current = {actions,scopeKey}
  const canRunReplyCode = Boolean(actions?.runReplyCode)
  const stable = useMemo<CodeEditingActions>(() => ({
    editStatus: actions?.editStatus,
    editReply: replyId => current.current.scopeKey === scopeKey ? current.current.actions?.editReply?.(replyId) : undefined,
    reviewCode: source => { if (current.current.scopeKey === scopeKey) current.current.actions?.reviewCode?.(source) },
    returnToScript: requestId => { if (current.current.scopeKey === scopeKey) current.current.actions?.returnToScript?.(requestId) },
    openCode: source => { if (current.current.scopeKey === scopeKey) current.current.actions?.openCode(source) },
    openFile: path => { if (current.current.scopeKey === scopeKey) current.current.actions?.openFile(path) },
    runReplyCode: canRunReplyCode ? async (language, code) => {
      if (current.current.scopeKey === scopeKey) return current.current.actions?.runReplyCode?.(language, code)
    } : undefined,
  }), [scopeKey, actions?.editStatus, canRunReplyCode])
  return actions ? stable : undefined
}
