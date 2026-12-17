import { ensureSyntaxTree, matchBrackets } from '@codemirror/language'
import type { EditorState } from '@codemirror/state'

export type ScriptSymbol = { name: string; line: number; end: number; kind: 'function' | 'class' | 'variable' | 'section' }
const maxSymbols = 500

export function scriptOutline(state: EditorState, language: 'python' | 'R'): ScriptSymbol[] | undefined {
  const { doc } = state
  if (doc.length > 300_000) return undefined
  const tree = ensureSyntaxTree(state, doc.length, 75)
  if (!tree) return undefined
  const symbols: ScriptSymbol[] = []
  if (language === 'python') {
    tree.iterate({ enter(node) {
      if (symbols.length >= maxSymbols) return false
      const kind = node.name === 'FunctionDefinition' ? 'function' : node.name === 'ClassDefinition' ? 'class' :
        node.name === 'AssignStatement' ? 'variable' : undefined
      if (!kind) return
      const name = node.node.getChild('VariableName')
      if (!name) return
      const start = node.node.parent?.name === 'DecoratedStatement' ? node.node.parent.from : node.from
      symbols.push({ name: doc.sliceString(name.from, name.to), line: doc.lineAt(start).number,
        end: doc.lineAt(Math.max(start, node.to - 1)).number, kind })
    } })
  }
  for (let number = 1; number <= doc.lines && symbols.length < maxSymbols; number++) {
    const line = doc.line(number)
    const depth = line.text.search(/\S/)
    if (depth < 0 || /string/i.test(tree.resolveInner(line.from + depth, 1).name)) continue
    if (/^\s*#\s*%%/.test(line.text) || (language === 'R' && /^\s*#.*-{4,}\s*$/.test(line.text))) {
      symbols.push({ name: line.text.trim().slice(0, 160), line: number, end: number, kind: 'section' })
    }
    if (language !== 'R') continue
    const assignment = /^\s*([\p{L}_.][\p{L}_.\d]*)\s*(?:<<-|<-|=(?!=))\s*(function\s*\()?/u.exec(line.text)
    if (!assignment) continue
    let end = number
    if (assignment[2]) {
      const parameters = matchBrackets(state, line.from + assignment[0].lastIndexOf('('), 1)
      if (parameters?.matched && parameters.end) {
        const brace = /^\s*\{/.exec(doc.sliceString(parameters.end.to, parameters.end.to + 1024))
        const body = brace && matchBrackets(state, parameters.end.to + brace[0].length - 1, 1)
        if (body && body.matched && body.end) end = doc.lineAt(body.end.from).number
      }
    }
    symbols.push({ name: assignment[1]!, line: number, end, kind: assignment[2] ? 'function' : 'variable' })
  }
  return symbols.sort((a, b) => a.line - b.line)
}
