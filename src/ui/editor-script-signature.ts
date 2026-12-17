import { ensureSyntaxTree, matchBrackets } from '@codemirror/language'
import { EditorState, StateEffect, StateField, type Extension, type Text } from '@codemirror/state'
import { EditorView, showTooltip } from '@codemirror/view'
import type { SyntaxNode, Tree } from '@lezer/common'
import { t } from './i18n/index.js'

type ScriptLanguage = 'python' | 'R'
type Signature = { label: string; from: number; scopeFrom: number; scopeTo: number }
const maxLength = 50_000
const cachedSignatures = new WeakMap<Text, { language: ScriptLanguage; definitions: Map<string, Signature[]> }>()
const setSignatureFocus = StateEffect.define<boolean>()
const signatureFocus = StateField.define({
  create: () => false,
  update(focused, transaction) {
    for (const effect of transaction.effects) if (effect.is(setSignatureFocus)) return effect.value
    return focused
  },
})

function inLiteral(tree: Tree, pos: number, side: -1 | 1) {
  return /string|comment/i.test(tree.resolveInner(pos, side).name)
}

function pythonCall(state: EditorState, tree: Tree, head: number) {
  for (let node: SyntaxNode | null = tree.resolveInner(head, -1); node; node = node.parent) {
    if (node.name !== 'ArgList' || node.parent?.name !== 'CallExpression') continue
    const end = node.getChild(')')
    if (head <= node.from || (end && head > end.from)) continue
    const name = node.prevSibling
    return name?.name === 'VariableName' ? state.doc.sliceString(name.from, name.to) : undefined
  }
}

function rCall(state: EditorState, tree: Tree, head: number) {
  const start = Math.max(0, head - 4_096)
  const prefix = state.doc.sliceString(start, head)
  let parens = 0
  for (let index = prefix.length - 1; index >= 0; index--) {
    const char = prefix[index]
    if ((char !== '(' && char !== ')') || inLiteral(tree, start + index, 1)) continue
    if (char === ')') { parens++; continue }
    if (parens > 0) { parens--; continue }
    const match = /([\p{L}.][\p{L}\p{N}._]*)[ \t]*$/u.exec(prefix.slice(Math.max(0, index - 160), index))
    if (!match) continue
    const from = index - match[0].length
    const before = prefix.slice(Math.max(0, from - 64), from)
    if ((start > 0 && from === 0) || /[$@:][ \t]*$|[\p{L}\p{N}._]$/u.test(before)) return
    return match[1]
  }
}

function signatures(state: EditorState, tree: Tree, language: ScriptLanguage) {
  const cached = cachedSignatures.get(state.doc)
  if (cached?.language === language) return cached.definitions
  const definitions = new Map<string, Signature[]>()
  const add = (name: string, from: number, open: number, close: number, owner?: SyntaxNode) => {
    if (close - open > 240) return
    const entries = definitions.get(name) ?? []
    const scope = owner?.getChild('Body') ?? owner
    entries.push({ label: name + state.doc.sliceString(open, close), from,
      scopeFrom: scope?.from ?? 0, scopeTo: scope?.to ?? state.doc.length })
    definitions.set(name, entries)
  }
  if (language === 'python') {
    tree.iterate({ enter({ name, node }) {
      if (name !== 'FunctionDefinition') return
      const symbol = node.getChild('VariableName')
      const params = node.getChild('ParamList')
      if (!symbol || !params?.getChild(')')) return
      let owner = node.parent
      while (owner && owner.name !== 'FunctionDefinition' && owner.name !== 'ClassDefinition') owner = owner.parent
      add(state.doc.sliceString(symbol.from, symbol.to), node.from, params.from, params.to, owner ?? undefined)
    } })
  } else {
    for (const match of state.doc.toString().matchAll(/^[ \t]*([\p{L}.][\p{L}\p{N}._]*)\s*(?:<<-|<-|=(?!=))\s*(?:function|\\)\s*\(/gmu)) {
      if (inLiteral(tree, match.index + match[0].indexOf(match[1]!), 1)) continue
      const open = match.index + match[0].length - 1
      const closing = matchBrackets(state, open, 1, { maxScanDistance: 240 })
      if (closing?.matched && closing.end) add(match[1]!, match.index, open, closing.end.to)
    }
  }
  cachedSignatures.set(state.doc, { language, definitions })
  return definitions
}

export function scriptCallSignature(state: EditorState, language: ScriptLanguage) {
  const { main, ranges } = state.selection
  if (ranges.length !== 1 || !main.empty || state.doc.length > maxLength) return
  const tree = ensureSyntaxTree(state, state.doc.length, 20)
  if (!tree || inLiteral(tree, main.head, -1)) return
  const name = language === 'python' ? pythonCall(state, tree, main.head) : rCall(state, tree, main.head)
  if (!name) return
  const entries = signatures(state, tree, language).get(name)
  const visible = entries?.filter(item => item.scopeFrom <= main.head && main.head <= item.scopeTo)
  if (!visible?.length) return
  // Prefer the closest scope, then the latest preceding declaration in that scope.
  const smallestScope = Math.min(...visible.map(item => item.scopeTo - item.scopeFrom))
  const local = visible.filter(item => item.scopeTo - item.scopeFrom === smallestScope)
  return (local.findLast(item => item.from <= main.head) ?? local[0])?.label
}

export function editorScriptSignature(language: string): Extension {
  if (language !== 'python' && language !== 'R') return []
  return [
    signatureFocus,
    EditorView.focusChangeEffect.of((_state, focused) => setSignatureFocus.of(focused)),
    showTooltip.compute(['doc', 'selection', signatureFocus, EditorState.phrases], state => {
      if (!state.field(signatureFocus)) return null
      const label = scriptCallSignature(state, language)
      if (!label) return null
      return {
        pos: state.selection.main.head,
        above: true,
        create() {
          const dom = document.createElement('code')
          dom.className = 'cm-script-signature'
          dom.setAttribute('role', 'tooltip')
          dom.setAttribute('aria-label', t('函数参数'))
          dom.textContent = label
          return { dom }
        },
      }
    }),
  ]
}
