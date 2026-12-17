import { pythonLanguage } from '@codemirror/lang-python'
import { stripAnsi } from './ansi.js'
import { rMissingObject, type ScriptRuntimeIssue } from './editor-runtime-diagnostic.js'
import type { EditorKernelLanguage, EditorKernelObject } from './editor-kernel-objects.js'

export type RuntimeNameQuery =
  | { kind: 'variable'; name: string }
  | { kind: 'field'; name: string; symbol: string; attribute: boolean }

type KernelError = ScriptRuntimeIssue['error']

function pythonMissing(error: KernelError, message: string) {
  if (error.ename === 'NameError' || error.ename === 'UnboundLocalError') {
    const name = /\b(?:name|variable) ['"]([^'"\r\n]+)['"]/.exec(message)?.[1]
    if (name) return { kind: 'variable' as const, name }
  }
  if (error.ename === 'AttributeError') {
    const name = /\bhas no attribute ['"]([^'"\r\n]+)['"]/.exec(message)?.[1]
    if (name) return { kind: 'field' as const, name, attribute: true }
  }
  if (error.ename === 'KeyError') {
    const name = /\[\s*['"]([^'"\r\n]+)['"]\s*\] not in index\b/i.exec(message)?.[1] ??
      /None of \[Index\(\[['"]([^'"\r\n]+)['"]\], dtype=['"][^'"]+['"]\)\] are in the \[columns\]/i.exec(message)?.[1] ??
      /^(['"])([^'"\r\n]+)\1$/.exec(message.trim())?.[2]
    if (name && !name.startsWith('[')) return { kind: 'field' as const, name, attribute: false }
  }
}

function pythonReceivers(source: string, field: string, attribute: boolean): Set<string> {
  const symbols = new Set<string>()
  const tree = pythonLanguage.parser.parse(source)
  tree.iterate({ enter({ name, node }) {
    if (name !== 'MemberExpression') return
    let receiver = node.firstChild
    if (!receiver) return
    const operator = receiver.nextSibling
    const argument = operator?.nextSibling
    if (attribute) {
      if (operator?.name !== '.' || argument?.name !== 'PropertyName' ||
          source.slice(argument.from, argument.to) !== field) return
    } else {
      if (operator?.name !== '[') return
      let index = argument
      if (receiver.name === 'MemberExpression' && receiver.lastChild?.name === 'PropertyName' &&
          ['loc', 'at'].includes(source.slice(receiver.lastChild.from, receiver.lastChild.to))) {
        while (index && index.name !== ',') index = index.nextSibling
        index = index?.nextSibling
        receiver = receiver.firstChild
      }
      if (!index) return
      const labels = index.name === 'ArrayExpression' ? index.getChildren('String') :
        index.name === 'String' ? [index] : []
      if (!labels.some(label => {
        const value = source.slice(label.from, label.to)
        return value === "'" + field + "'" || value === '"' + field + '"'
      })) return
    }
    if (receiver?.name === 'VariableName') symbols.add(source.slice(receiver.from, receiver.to))
  } })
  return symbols
}

const rColumn = /Column [\x60‘'"]([^\x60’'"\r\n]+)[\x60’'"] (?:doesn['’]t exist|does not exist|not found)/gi

const rIdentifier = '(?:\x60[^\x60\r\n]+\x60|[\\p{L}.][\\p{L}\\p{N}_.]*)'
const dplyrCall = '(?:dplyr\\s*::\\s*)?(?:select|rename|relocate|pull|mutate|transmute|filter|summarise|summarize|arrange|group_by|distinct)\\s*\\('
const rDirect = new RegExp('(?:^|[^\\p{L}\\p{N}_.:])' + dplyrCall +
  '\\s*(?:\\.data\\s*=\\s*)?(' + rIdentifier + ')\\s*,', 'gu')
const rPipe = new RegExp('(?:^|[^\\p{L}\\p{N}_.:$])(' + rIdentifier + ')\\s*(?:\\|>|%>%)\\s*' + dplyrCall, 'gu')

function rReceivers(source: string, error: string) {
  const symbols = new Set<string>()
  const call = /(?:^|\n)[ \t]*Error in (.+?):[ \t]+/.exec(error)?.[1]
  // Ignore comments and string literals when identifying the frame.
  const code = source.replace(
    /#[^\n]*|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'/g,
    token => token.replace(/[^\n]/g, ' '),
  )
  const pipes = [...code.matchAll(rPipe)]
  const direct = [...code.matchAll(rDirect)].filter(match =>
    !/(?:\|>|%>%)\s*$/.test(code.slice(Math.max(0, match.index - 128), match.index + 1)))
  // The reported call can omit the left side of a pipe.
  const declared = call && !pipes.length ? [...call.matchAll(rDirect)] : []
  const candidates = declared.length ? declared : [...pipes, ...direct]
  for (const [, match] of candidates) {
    if (match) symbols.add(match.startsWith('\x60') ? match.slice(1, -1) : match)
  }
  return symbols
}

export function runtimeNameQuery(language: EditorKernelLanguage, source: string, error: KernelError): RuntimeNameQuery | undefined {
  const message = stripAnsi(error.evalue.slice(0, 8192))
  if (language === 'python') {
    const missing = pythonMissing(error, message)
    if (!missing || missing.name.length > 256) return
    if (missing.kind === 'variable') return missing
    if (source.length > 65_536) return
    const symbols = pythonReceivers(source, missing.name, missing.attribute)
    const symbol = symbols.size === 1 ? symbols.values().next().value : undefined
    if (symbol && symbol.length <= 256) return { ...missing, symbol }
  } else {
    const trace = stripAnsi((message + '\n' + error.traceback.join('\n')).slice(0, 16_384))
    const columns = new Set([...trace.matchAll(rColumn)].map(match => match[1]!))
    if (columns.size) {
      if (columns.size !== 1 || source.length > 65_536) return
      const name = columns.values().next().value
      const symbols = rReceivers(source, trace)
      const symbol = symbols.size === 1 ? symbols.values().next().value : undefined
      if (name && name.length <= 256 && symbol && symbol.length <= 256) {
        return { kind: 'field', name, symbol, attribute: false }
      }
    } else {
      const name = rMissingObject(trace)
      if (name && name.length <= 256) return { kind: 'variable', name }
    }
  }
}

function nearName(expected: string, actual: string) {
  const key = Array.from(expected.toLowerCase())
  const name = Array.from(actual.toLowerCase())
  if (Math.abs(name.length - key.length) > 1) return false
  let i = 0
  while (i < name.length && name[i] === key[i]) i++
  if (name.length === key.length && i + 1 < key.length && name[i] === key[i + 1] && name[i + 1] === key[i] &&
      name.slice(i + 2).join('') === key.slice(i + 2).join('')) return true
  return name.slice(i + Number(name.length >= key.length)).join('') ===
    key.slice(i + Number(key.length >= name.length)).join('')
}

export function runtimeNameHints(query: RuntimeNameQuery, objects: readonly Pick<EditorKernelObject, 'name' | 'type' | 'members'>[]): string[] {
  const object = query.kind === 'field' ? objects.find(row => row.name === query.symbol) : undefined
  const candidates = query.kind === 'variable' ? objects.map(row => row.name) :
    query.attribute && object?.type === 'dict' ? [] : object?.members ?? []
  const hints = new Set<string>()
  for (const candidate of candidates) {
    if (candidate !== query.name && candidate.length <= 256 && !/[\x00-\x1f\x7f]/.test(candidate) &&
        nearName(query.name, candidate)) hints.add(candidate)
    if (hints.size === 3) break
  }
  return [...hints]
}
