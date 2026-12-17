import { ensureSyntaxTree } from '@codemirror/language'
import type { EditorState } from '@codemirror/state'
import type { SyntaxNode, Tree } from '@lezer/common'
import { scriptOutline } from './script-outline.js'
import type { CodeSelection } from './state/code-editor.js'
import { t } from './i18n/index.js'

export type ScriptRunMode = 'statement' | 'all' | 'line' | 'function' | 'section'

interface Range { from: number; to: number }
type LocatedSelection = CodeSelection & { fromLine: number; toLine: number }
const maxParsedLength = 300_000

function uncertainStatement() {
  return new Error(t('无法确认完整表达式，请手动选择要运行的代码'))
}

function parsedTree(state: EditorState): Tree {
  const tree = state.doc.length <= maxParsedLength ? ensureSyntaxTree(state, state.doc.length, 100) : null
  if (!tree) throw uncertainStatement()
  return tree
}

function codeRange(state: EditorState, { from, to }: Range): LocatedSelection {
  const text = state.sliceDoc(from, to)
  if (!text.trim() || /^\s*#.*$/.test(text)) throw new Error(t('没有可运行的代码'))
  return { from, to, text, fromLine: state.doc.lineAt(from).number, toLine: state.doc.lineAt(Math.max(from, to - 1)).number }
}

function pythonStatement(state: EditorState, tree: Tree, head: number): Range {
  const line = state.doc.lineAt(head)
  const first = line.text.search(/\S/)
  if (first < 0) throw uncertainStatement()
  const position = Math.max(line.from + first, Math.min(head, line.to - 1))
  let inner = tree.resolveInner(position, 1)
  if (inner.name === 'Script' || (inner.name === 'Comment' && inner.from > line.from + first)) {
    inner = tree.resolveInner(line.from + first, 1)
  }
  if (inner.name === 'Comment') throw uncertainStatement()
  let node: SyntaxNode = inner
  while (node.parent?.parent && !(node.parent.name === 'StatementGroup' && !node.parent.parent.parent)) node = node.parent
  if (!node.parent || node.name === ';' || node.name === 'Comment') throw uncertainStatement()
  let invalid = false
  node.cursor().iterate(child => { if (child.type.isError) invalid = true })
  if (invalid) throw uncertainStatement()
  return { from: node.from, to: node.to }
}

/** Find complete R statements and the first position whose structure is uncertain. */
export function scanRStatements(state: EditorState): { ranges: readonly Range[]; uncertainAt?: number } {
  const text = state.doc.toString()
  const result: Range[] = []
  const groups: { end: string; head: boolean }[] = []
  const heads = new Set(['if', 'for', 'while', 'function'])
  const closers = ')]}'
  const rawStart = /[rR](["'])(-*)([([{])/y
  const identifier = /[\p{L}_.][\p{L}\p{N}_.]*/uy
  let start = -1
  let last = ''
  let bodyPending = false
  let rawEnd = ''
  let quote = ''
  let end = 0, i = 0
  let uncertainAt: number | undefined
  const complete = () => !groups.length && !quote && !rawEnd && !bodyPending && !heads.has(last) &&
    last !== '\\' && !/[+*/^=<>~|&$:@!%,-]$/.test(last)
  const finish = () => {
    if (start >= 0 && end > start) result.push({ from: start, to: end })
    start = -1; end = 0; last = ''; bodyPending = false
  }

  while (i < text.length) {
    const char = text[i]!
    if (rawEnd) {
      const found = text.indexOf(rawEnd, i)
      if (found < 0) break
      end = i = found + rawEnd.length
      rawEnd = ''; last = 'literal'
      continue
    }
    if (quote) {
      if (char === '\\') { i += 2; continue }
      i++
      if (char === quote) { quote = ''; end = i; last = 'literal' }
      continue
    }
    if (char === '\n' || char === ';') {
      if (complete() && (char === ';' || !/^\s*(?:#[^\n]*\n\s*)*else\b/.test(text.slice(i + 1, i + 500)))) finish()
      else if (char === ';' && !groups.length) { uncertainAt = i; break }
      i++
      continue
    }
    if (/\s/.test(char)) { i++; continue }
    if (char === '#') {
      const newline = text.indexOf('\n', i)
      i = newline < 0 ? text.length : newline
      continue
    }
    if (start < 0) start = i
    const pendingHead = !groups.length && (heads.has(last) || last === '\\')
    bodyPending = false
    if (char === 'r' || char === 'R') {
      rawStart.lastIndex = i
      const raw = rawStart.exec(text)
      if (raw) {
        rawEnd = closers['([{'.indexOf(raw[3]!)]! + raw[2]! + raw[1]!
        i = rawStart.lastIndex
        continue
      }
    }
    if (char === '"' || char === "'" || char === '`') {
      quote = char
      i++
      continue
    }
    if (char === '%') {
      // R infix operators can contain characters that would normally open a comment or group.
      const close = text.indexOf('%', i + 1)
      if (close < 0 || text.slice(i + 1, close).includes('\n')) { uncertainAt = i; break }
      last = '%'
      end = i = close + 1
      continue
    }
    identifier.lastIndex = i
    const word = identifier.exec(text)?.[0]
    if (word) {
      last = word
      bodyPending = !groups.length && (word === 'else' || word === 'repeat')
      end = i += word.length
      continue
    }
    const open = '([{'.indexOf(char)
    if (open >= 0) groups.push({ end: closers[open]!, head: pendingHead && char === '(' })
    if (closers.includes(char)) {
      const group = groups.pop()
      if (!group || group.end !== char) { uncertainAt = i; break }
      if (group.head) bodyPending = true
    }
    last = char
    end = ++i
  }
  if (i === text.length && complete()) finish()
  uncertainAt ??= start >= 0 ? start : undefined
  return uncertainAt === undefined ? { ranges: result } : { ranges: result, uncertainAt }
}

export function scriptExecutionRange(state: EditorState, language: 'python' | 'R', mode: Exclude<ScriptRunMode, 'all'>): { range: LocatedSelection; next?: number } {
  if (state.selection.ranges.length !== 1) throw new Error(t('请只保留一个光标或选区'))
  const { main } = state.selection
  const line = state.doc.lineAt(main.head)
  if (mode === 'line') return { range: codeRange(state, line) }
  if (mode === 'statement' && !main.empty) {
    const range = codeRange(state, main)
    return { range, next: nextStatement(state, range) }
  }
  const tree = parsedTree(state)
  if (mode === 'statement') {
    const position = Math.max(main.head, line.from + Math.max(0, line.text.search(/\S/)))
    let candidate: Range | undefined
    if (language === 'python') candidate = pythonStatement(state, tree, position)
    else {
      const { ranges } = scanRStatements(state)
      candidate = ranges.find(item => item.from <= position && position <= item.to)
        ?? ranges.findLast(item => item.to <= position && item.to >= line.from &&
          /^\s*(?:#.*)?$/.test(state.doc.sliceString(item.to, line.to)))
    }
    if (!candidate) throw uncertainStatement()
    const range = codeRange(state, candidate)
    return { range, next: nextStatement(state, range) }
  }
  if (mode === 'function') {
    const fn = scriptOutline(state, language)?.filter(item => item.kind === 'function' && item.line <= line.number && item.end >= line.number).at(-1)
    if (fn) return { range: codeRange(state, { from: state.doc.line(fn.line).from, to: state.doc.line(fn.end).to }) }
    if (language === 'R') {
      const statement = scanRStatements(state).ranges.find(item => item.from <= main.head && main.head <= item.to)
      if (statement && /^(?:[\p{L}_.][\p{L}\d_.]*\s*(?:<-|=)\s*)?(?:function\s*|\\)\(/u.test(state.sliceDoc(statement.from, statement.to))) {
        return { range: codeRange(state, statement) }
      }
    }
    throw new Error(t('请把光标放在完整函数内，或手动选择代码'))
  }

  let first = 1, last = state.doc.lines, found = false
  for (let n = 1; n <= state.doc.lines; n++) {
    const candidate = state.doc.line(n)
    if (!/^\s*#\s*%%/.test(candidate.text) && !(language === 'R' && /^\s*#.*-{4,}\s*$/.test(candidate.text))) continue
    const offset = candidate.text.indexOf('#')
    if (!/comment/i.test(tree.resolveInner(candidate.from + offset, 1).name)) continue
    found = true
    if (n <= line.number) first = n + 1
    else { last = n - 1; break }
  }
  if (!found) throw new Error(t('请先用 # %% 分隔代码段'))
  if (last < first) throw new Error(t('没有可运行的代码'))
  return { range: codeRange(state, { from: state.doc.line(first).from, to: state.doc.line(last).to }) }
}

function nextStatement(state: EditorState, range: LocatedSelection): number {
  const lineAtEnd = state.doc.lineAt(range.to)
  if (lineAtEnd.number === range.toLine) {
    const delimiter = /^\s*;\s*(?=[^#\s])/.exec(state.doc.sliceString(range.to, lineAtEnd.to))
    if (delimiter) return range.to + delimiter[0].length
  }
  for (let n = range.toLine + 1; n <= state.doc.lines; n++) {
    const line = state.doc.line(n)
    if (!/^\s*(?:#|$)/.test(line.text)) return line.from
  }
  return state.doc.length
}
