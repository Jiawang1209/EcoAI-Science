import { ensureSyntaxTree } from '@codemirror/language'
import type { EditorState } from '@codemirror/state'
import { hoverTooltip } from '@codemirror/view'
import type { ResponseOf } from '../protocol/operations.js'
import type { KernelObjectCandidates } from '../protocol/kernel-variable-context.js'
import { t, tf } from './i18n/index.js'

type Variables = Extract<ResponseOf<'listVariables'>, { supported: true }>
export type EditorKernelObject = Variables['variables'][number]
export type EditorKernelLanguage = 'python' | 'R'
export type EditorKernelLookup = { symbol?: string; candidates?: KernelObjectCandidates }
export interface EditorKernelObjectPort {
  revisions: Partial<Record<EditorKernelLanguage, string>>
  recentRuns: Partial<Record<EditorKernelLanguage, { instanceId: string; cellId: string }>>
  load: (language: EditorKernelLanguage, lookup: EditorKernelLookup) => Promise<readonly EditorKernelObject[]>
}
export interface EditorKernelQuery {
  revision: string | undefined
  load?: ((lookup: EditorKernelLookup) => Promise<readonly EditorKernelObject[]>) | undefined
}

export function editorObjectAt(state: EditorState, pos: number, side: -1 | 1, language: EditorKernelLanguage) {
  const tree = ensureSyntaxTree(state, Math.min(pos + 1, state.doc.length), 12)
  const token = tree?.resolveInner(pos, side)
  if (!token) return
  let { from, to } = token
  let name = state.doc.sliceString(from, to)
  if (language === 'python') {
    if (token.name !== 'VariableName') return
  } else if (token.name === 'string.special' && /^`[^`\\]+`$/.test(name)) {
    name = name.slice(1, -1)
  } else {
    if (/string|comment/i.test(token.name)) return
    const line = state.doc.lineAt(pos)
    const left = /[\p{L}\p{N}_.]+$/u.exec(state.doc.sliceString(Math.max(line.from, pos - 257), pos))?.[0] ?? ''
    const right = /^[\p{L}\p{N}_.]+/u.exec(state.doc.sliceString(pos, Math.min(pos + 257, line.to)))?.[0] ?? ''
    if (side === 1 ? !right : !left) return
    name = left + right
    if (!/^(?:\p{L}|\.(?![0-9]))[\p{L}\p{N}_.]*$/u.test(name)) return
    from = pos - left.length
    to = pos + right.length
  }
  if (!name || name.length > 256 || /[\x00-\x1f\x7f]/.test(name)) return
  if (language === 'R' && /[$@:]\s*$/.test(state.doc.sliceString(Math.max(0, from - 64), from))) return
  return { from, to, name }
}

export function editorKernelObjectHover(language: string, query: () => EditorKernelQuery) {
  if (language !== 'python' && language !== 'R') return []
  const kernelLanguage = language
  return hoverTooltip(async (view, pos, side) => {
    const { revision, load } = query()
    if (!revision || !load) return null
    const { state } = view
    const symbol = editorObjectAt(state, pos, side, kernelLanguage)
    if (!symbol) return null
    const result = await load({ symbol: symbol.name }).catch(() => [])
    const object = result.find(row => row.name === symbol.name)
    if (!object || query().revision !== revision ||
        view.state.doc !== state.doc || !view.dom.isConnected) return null
    return {
      pos: symbol.from,
      end: symbol.to,
      create() {
        const dom = document.createElement('div')
        dom.className = 'cm-kernel-object-preview'
        dom.setAttribute('role', 'tooltip')
        dom.setAttribute('aria-label', t('内核对象预览'))
        const name = document.createElement('strong')
        name.textContent = tf('内核对象 · {0}', object.name)
        const details = document.createElement('div')
        details.textContent = [object.type, object.dimensions].filter(Boolean).join(' · ')
        dom.append(name, details)
        if (object.preview) {
          const preview = document.createElement('code')
          preview.textContent = object.preview + (object.previewTruncated ? '…' : '')
          dom.append(preview)
        }
        return { dom }
      },
    }
  }, { hoverTime: 500, hideOnChange: true })
}
