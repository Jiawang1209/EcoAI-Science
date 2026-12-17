import type { Completion, CompletionSource } from '@codemirror/autocomplete'
import { ensureSyntaxTree } from '@codemirror/language'
import type { EditorState } from '@codemirror/state'
import { editorObjectAt, type EditorKernelLanguage, type EditorKernelQuery } from './editor-kernel-objects.js'

type Access = { from: number; symbol: string; operator: '.' | '$' | '::' | '['; quote?: string; backtick?: boolean }
const pythonAccess = /([\p{L}_][\p{L}\p{N}_]*)[ \t]*(\.[ \t]*|\[[ \t]*["'])([^\n"'\]\\]*)$/u
const rAccess = /(`[^`\r\n]+`|[\p{L}.][\p{L}\p{N}_.]*)[ \t]*(::|\$)[ \t]*(`?)([\p{L}\p{N}_. \t]*)$/u
const pythonIdentifier = /^[\p{L}_][\p{L}\p{N}_]*$/u
const rIdentifier = /^(?:\p{L}|\.(?![0-9]))[\p{L}\p{N}_.]*$/u
const pythonKeywords = new Set('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' '))

export function editorFieldAccess(state: EditorState, pos: number, language: EditorKernelLanguage): Access | undefined {
  const line = state.doc.lineAt(pos)
  const start = Math.max(line.from, pos - 512)
  const source = state.doc.sliceString(start, pos)
  const match = (language === 'python' ? pythonAccess : rAccess).exec(source)
  if (!match) return
  const receiver = editorObjectAt(state, start + match.index, 1, language)
  if (!receiver || receiver.to !== start + match.index + match[1]!.length) return
  if (language === 'python') {
    const operator = match[2]!.startsWith('.') ? '.' : '['
    const typed = match[3]!
    if (operator === '.') {
      if (!/^[\p{L}\p{N}_]*$/u.test(typed)) return
      return { from: pos - typed.length, symbol: receiver.name, operator }
    }
    return { from: pos - typed.length, symbol: receiver.name, operator, quote: match[2]!.at(-1)! }
  }
  const backtick = !!match[3]
  const typed = match[4]!
  if (!backtick && !/^[\p{L}\p{N}_.]*$/u.test(typed)) return
  return { from: pos - typed.length - (backtick ? 1 : 0), symbol: receiver.name,
    operator: match[2] === '::' ? '::' : '$', backtick }
}

function fieldCompletion(label: string, field: Access, after: string): Completion | undefined {
  if (/[\x00-\x1f\x7f]/.test(label)) return
  const option: Completion = { label, detail: field.symbol, type: field.operator === '::' ? 'function' : 'property' }
  if (field.operator === '.') return pythonIdentifier.test(label) && !pythonKeywords.has(label) ? option : undefined
  if (field.operator === '[' && field.quote) {
    const escaped = label.replaceAll('\\', '\\\\').replaceAll(field.quote, '\\' + field.quote)
    const closing = after.startsWith(field.quote) ? '' : field.quote + (/^[ \t]*\]/.test(after) ? '' : ']')
    return { ...option, apply: escaped + closing }
  }
  if (rIdentifier.test(label) && !field.backtick) return option
  const escaped = label.replaceAll('\\', '\\\\').replaceAll('`', '\\`')
  return { ...option, apply: '`' + escaped + (after.startsWith('`') ? '' : '`') }
}

export function editorKernelCompletion(language: string, query: () => EditorKernelQuery): CompletionSource | undefined {
  if (language !== 'python' && language !== 'R') return
  return async context => {
    const { pos, state } = context
    const { revision, load } = query()
    if (!revision || !load || state.readOnly || state.selection.ranges.length !== 1) return null
    const usable = () => !context.aborted && query().revision === revision
    const field = editorFieldAccess(state, pos, language)
    if (field) {
      const candidates = field.operator === '::' ? 'exports' : 'members'
      const rows = await load({ symbol: field.symbol, candidates }).catch(() => [])
      if (!usable()) return null
      const object = rows.find(row => row.name === field.symbol)
      if (!object?.members?.length || (field.operator === '.' && object.type === 'dict')) return null
      const after = state.doc.sliceString(pos, pos + 3)
      const options = [...new Set(object.members)].flatMap(label => fieldCompletion(label, field, after) ?? [])
      const validFor = field.operator === '[' ? /^[^"'\r\n\\\]]*$/u :
        field.backtick ? /^`[\p{L}\p{N}_. \t]*$/u : /^[\p{L}\p{N}_.]*$/u
      return options.length ? { from: field.from, options, validFor } : null
    }
    if (!context.explicit) return null
    const tree = ensureSyntaxTree(state, pos, 12)
    if (!tree || /string|comment/i.test(tree.resolveInner(pos, -1).name)) return null
    const word = context.matchBefore(language === 'python' ? /[\p{L}\p{N}_]+/u : /[\p{L}\p{N}_.]+/u)
    const from = word?.from ?? pos
    if (/[$@:.]\s*$/.test(state.doc.sliceString(Math.max(0, from - 64), from))) return null
    const rows = await load({ candidates: 'names' }).catch(() => [])
    if (!usable()) return null
    const options: Completion[] = rows.flatMap(row => row.name && !/[\x00-\x1f\x7f]/.test(row.name)
      ? [{ label: row.name, detail: row.type, type: 'variable',
        ...(language === 'R' && !rIdentifier.test(row.name)
          ? { apply: '`' + row.name.replaceAll('\\', '\\\\').replaceAll('`', '\\`') + '`' } : {}) }]
      : [])
    return options.length ? { from, options, validFor: /^[\p{L}\p{N}_.]*$/u } : null
  }
}
