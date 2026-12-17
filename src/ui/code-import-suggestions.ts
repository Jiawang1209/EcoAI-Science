import { ensureSyntaxTree } from '@codemirror/language'
import type { EditorState } from '@codemirror/state'
import type { SyntaxNode, Tree } from '@lezer/common'
import { t } from './i18n/index.js'

const pythonAliases = new Map([
  ['np', 'numpy'], ['pd', 'pandas'], ['plt', 'matplotlib.pyplot'], ['sns', 'seaborn'],
])
const rFunctions = new Map([
  ['ggplot', 'ggplot2'], ['aes', 'ggplot2'], ['mutate', 'dplyr'], ['summarise', 'dplyr'], ['st_read', 'sf'],
])
const rGap = String.raw`(?:\s|#[^\n]*\n)*`
const rPackageArgument = new RegExp(String.raw`^${rGap}\(${rGap}(?:package${rGap}=${rGap})?(?:(["'])([\w.]+)\1|([\w.]+))${rGap}(?=[,)])`)

export interface ImportSuggestion {
  from: number
  insert: string
}

function* siblings(first: SyntaxNode | null): Iterable<SyntaxNode> {
  for (let node = first; node; node = node.nextSibling) yield node
}

function* pythonScopes(node: SyntaxNode | null): Generator<string, void> {
  while (node) {
    if (node.name === 'ParamList') {
      // Defaults and annotations resolve outside the function's parameter bindings.
      node = node.parent?.parent ?? null
      continue
    }
    if (/^(FunctionDefinition|ClassDefinition|LambdaExpression|.*ComprehensionExpression)$/.test(node.name)) {
      yield node.name + ':' + node.from
    }
    node = node.parent
  }
  yield 'module'
}

function pythonImports(state: EditorState, tree: Tree): string[] {
  const bindings = new Map<string, Set<string>>()
  const references: SyntaxNode[] = []
  const bind = (node: SyntaxNode, scope = pythonScopes(node.parent).next().value ?? 'module') => {
    const name = state.sliceDoc(node.from, node.to)
    if (!pythonAliases.has(name)) return
    const scopes = bindings.get(name) ?? new Set<string>()
    scopes.add(scope)
    bindings.set(name, scopes)
  }

  tree.iterate({ enter({ node, name }) {
    if (name === 'ImportStatement') {
      const start = node.getChild('import')
      let bound: SyntaxNode | undefined
      for (const part of siblings(start?.nextSibling ?? null)) {
        if (part.name === ',') { if (bound) bind(bound); bound = undefined }
        if (part.name === 'VariableName' && (!bound || part.prevSibling?.name === 'as')) bound = part
      }
      if (bound) bind(bound)
      return false
    }
    if (name !== 'VariableName' || !pythonAliases.has(state.sliceDoc(node.from, node.to))) return
    const parent = node.parent
    if (!parent) return
    if (node.prevSibling?.name === 'as') { bind(node); return }
    if (parent.name === 'FunctionDefinition' || parent.name === 'ClassDefinition') {
      if (node.prevSibling?.name === 'def' || node.prevSibling?.name === 'class') { bind(node, pythonScopes(parent.parent).next().value ?? 'module'); return }
    }
    if (parent.name === 'ParamList' && (!node.prevSibling || ['(', ',', '*', '**'].includes(node.prevSibling.name))) {
      bind(node, parent.parent ? parent.parent.name + ':' + parent.parent.from : 'module')
      return
    }

    let target = node
    while (target.parent && ['TupleExpression', 'ArrayExpression', 'ParenthesizedExpression'].includes(target.parent.name)) target = target.parent
    const container = target.parent?.name
    const following = [...siblings(target.nextSibling)]
    if ((container === 'AssignStatement' && following.some(part => ['AssignOp', 'TypeDef'].includes(part.name))) ||
        (container === 'NamedExpression' && target.nextSibling?.name === 'AssignOp') ||
        (container === 'ForStatement' && following.some(part => part.name === 'in')) ||
        (container?.endsWith('ComprehensionExpression') && target.prevSibling?.name === 'for')) {
      bind(node, pythonScopes(target.parent).next().value ?? 'module')
      return
    }
    if ((parent.name === 'ArgList' && node.nextSibling?.name === 'AssignOp') || node.prevSibling?.name === '.') return
    references.push(node)
  } })

  const used = new Set<string>()
  for (const node of references) {
    const name = state.sliceDoc(node.from, node.to)
    const scopes = bindings.get(name)
    if (![...pythonScopes(node.parent)].some(scope => scopes?.has(scope))) used.add(name)
  }
  return [...pythonAliases].flatMap(([name, pkg]) => used.has(name) ? ['import ' + pkg + ' as ' + name] : [])
}

function rImports(state: EditorState, tree: Tree): string[] {
  const loaded = new Set<string>()
  const used = new Set<string>()
  const bindings = new Set<string>()
  let previous = '', qualifier = ''
  let consumed = 0, parentheses = 0
  tree.iterate({ enter({ node, name }) {
    if (name === 'Document') return
    // The stream parser leaves delimiters in the gaps between its named tokens.
    // Count call parentheses without seeing delimiters inside quoted code.
    for (const delimiter of state.sliceDoc(consumed, node.from)) {
      if (delimiter === '(') parentheses++
      else if (delimiter === ')') parentheses = Math.max(0, parentheses - 1)
    }
    consumed = node.to
    if (name === 'comment') return
    const text = state.sliceDoc(node.from, node.to)
    const before = previous
    const qualified = ['$', '@', '::', ':::'].includes(before)
    const baseCall = before === '::' && qualifier === 'base'
    qualifier = previous
    previous = text
    if (name === 'functionName') {
      if (!qualified && rFunctions.has(text)) used.add(text)
      if ((!qualified || baseCall) && (text === 'library' || text === 'require')) {
        const call = state.sliceDoc(node.to, Math.min(state.doc.length, node.to + 1024))
        const pkg = rPackageArgument.exec(call)
        if (pkg) loaded.add((pkg[2] ?? pkg[3])!)
      }
    }
    if (/^variableName(?:[._]|$)/.test(name) && !qualified && rFunctions.has(text) &&
        (before === '->' || before === '->>' || /^\s*(?:<-|<<-)/.test(state.sliceDoc(node.to, node.to + 80)) ||
          (parentheses === 0 && /^\s*=(?!=)/.test(state.sliceDoc(node.to, node.to + 80))))) {
      bindings.add(text)
    }
  } })
  const packages = new Set<string>()
  for (const [name, pkg] of rFunctions) {
    if (used.has(name) && !bindings.has(name) && !loaded.has(pkg)) packages.add(pkg)
  }
  return [...packages].map(pkg => 'library(' + pkg + ')')
}

function isPythonDocstring(node: SyntaxNode): boolean {
  const expression = node.name === 'ExpressionStatement' ? node.firstChild : node
  if (!expression) return false
  if (expression.name === 'ParenthesizedExpression') {
    const nested = expression.firstChild?.nextSibling
    return !!nested && isPythonDocstring(nested)
  }
  return expression.name === 'String' || expression.name === 'ContinuedString'
}

function insertionPoint(state: EditorState, language: 'python' | 'R', tree: Tree): { from: number; inline: boolean } {
  if (language === 'python') {
    let first = true
    let headerEnd = 0
    for (const node of siblings(tree.topNode.firstChild)) {
      if (node.name === 'Comment') { headerEnd = node.to; continue }
      const statements = node.name === 'StatementGroup' ? [...siblings(node.firstChild)] : [node]
      for (const statement of statements) {
        if (statement.name === ';' || statement.name === 'Comment') continue
        const code = state.sliceDoc(statement.from, statement.to)
        const docstring = first && isPythonDocstring(statement) && !/^\s*(?:\(\s*)?[fb]/i.test(code)
        first = false
        if (docstring || (statement.name === 'ImportStatement' && /^from\s+__future__\s+import\b/.test(code))) {
          headerEnd = statement.to
          continue
        }
        const line = state.doc.lineAt(statement.from)
        return headerEnd > line.from ? { from: statement.from, inline: true } : { from: line.from, inline: false }
      }
    }
  } else {
    for (let i = 1; i <= state.doc.lines; i++) {
      const line = state.doc.line(i)
      if (/^\s*(?:#'|[^#\s])/.test(line.text)) return { from: line.from, inline: false }
    }
  }
  return { from: state.doc.length, inline: false }
}

/** Infer common imports from the live syntax tree, without loading packages or running code. */
export function suggestImports(state: EditorState, language: 'python' | 'R'): ImportSuggestion | undefined {
  const tree = state.doc.length <= 300_000 ? ensureSyntaxTree(state, state.doc.length, 100) : null
  if (!tree) throw new Error(t('脚本暂时无法解析，请缩小范围后重试'))
  const rows = language === 'python' ? pythonImports(state, tree) : rImports(state, tree)
  if (!rows.length) return undefined
  const { from, inline } = insertionPoint(state, language, tree)
  if (inline) return { from, insert: rows.join('; ') + '; ' }
  const newline = state.lineBreak
  const prefix = from && state.doc.lineAt(from).from !== from ? newline : ''
  return { from, insert: prefix + rows.join(newline) + newline }
}
