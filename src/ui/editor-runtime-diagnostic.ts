import type { Cell } from '../protocol/notebook-cells.js'
import { stripAnsi } from './ansi.js'
import type { CodeDocument } from './state/code-editor.js'

type KernelError = Extract<Cell['outputs'][number]['output'], { kind: 'error' }>

export interface ScriptRuntimeIssue {
  error: KernelError
  line?: number
}

function pythonErrorLine(trace: string, lines: readonly string[]) {
  const valid = (value: string | undefined) => value !== undefined && Number(value) > 0 && Number(value) <= lines.length
  const frames = [...trace.matchAll(/^[ \t]*(?:Cell In\[(\d+)\], line (\d+)|File ["'](<ipython-input[^>"'\n]+>)["'], line (\d+))/gim)]
  if (frames.length) {
    const identity = frames[0]![1] ?? frames[0]![3]
    const frame = frames.findLast(match => (match[1] ?? match[3]) === identity && valid(match[2] ?? match[4]))
    if (frame) return Number(frame[2] ?? frame[4])
  }
  // Older IPython tracebacks may only mark a line with an arrow. The accompanying
  // source must agree with this run, as arrows can also occur in other frames.
  const arrows = new Set([...trace.matchAll(/^[ \t]*-+>[ \t]*(\d+)[ \t]+(\S.*?)\s*$/gm)]
    .filter(([, number, source]) => valid(number) && lines[Number(number) - 1]?.trim() === source?.trim())
    .map(([, number]) => Number(number)))
  if (arrows.size === 1) return arrows.values().next().value
}

export function rMissingObject(message: string) {
  return /\bobject ['‘“"]([^'’”"\r\n]+)['’”"] not found\b/i.exec(message)?.[1] ??
    /(?:找不到对象|没有找到对象)\s*['‘“"]([^'’”"\r\n]+)['’”"]/.exec(message)?.[1]
}

export function rMissingColumns(message: string) {
  return new Set(Array.from(message.matchAll(
    /Column [\x60‘'"]([^\x60’'"\r\n]+)[\x60’'"] (?:doesn['’]t exist|does not exist|not found)/gi,
  ), match => match[1]!))
}

function rErrorLine(trace: string, lines: readonly string[]) {
  const parsed = /<text>:(\d+):\d+:/.exec(trace)
  if (parsed) return Number(parsed[1])
  // IRkernel does not consistently provide source positions for evaluated
  // expressions. Use its reported call only when it identifies one source line.
  const call = /(?:^|\n)[ \t]*Error in (.+?):[ \t]+/.exec(trace)?.[1]?.trim()
  if (call) {
    const line = lines.findIndex(source => source.trim() === call)
    if (line >= 0 && line === lines.findLastIndex(source => source.trim() === call)) return line + 1
  }
  // Some errors report only a missing name. Ignore comments and string
  // literals and locate that name only if all occurrences are on one line.
  const columns = rMissingColumns(trace)
  if (columns.size > 1) return
  const name = columns.values().next().value ?? rMissingObject(trace)
  if (!name) return
  const code = lines.join('\n')
  const tokens = /#[^\n]*|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|`(?:\\[\s\S]|[^`\\])*`|[\p{L}_.][\p{L}\p{N}_.]*/gu
  const first = [...code.matchAll(tokens)].filter(([token]) => token === name || token === '`' + name + '`')
  if (!first.length) return
  const start = first[0]!.index
  const end = first.at(-1)!.index
  if (!code.slice(start, end).includes('\n')) return code.slice(0, start).split('\n').length
}

export function scriptRuntimeIssue(doc: CodeDocument, cell?: Cell): ScriptRuntimeIssue | undefined {
  const run = doc.lastRun
  if (!run?.cellId || run.snapshot !== doc.text || doc.running || doc.language !== run.language ||
      cell?.id !== run.cellId || cell.who !== 'you' || cell.status !== 'error' || cell.orphan || cell.interrupted ||
      !cell.languageKnown || cell.language !== run.language || cell.code !== run.code) return
  const error = cell.outputs.findLast(item => item.output.kind === 'error')?.output
  if (error?.kind !== 'error' || error.ename === 'KeyboardInterrupt') return

  const document = run.snapshot.replace(/\r\n/g, '\n')
  const code = run.code.replace(/\r\n/g, '\n')
  const from = run.selection ? run.selectionFrom : 0
  if (from === undefined || !Number.isSafeInteger(from) || from < 0 || document.slice(from, from + code.length) !== code ||
      (!run.selection && document !== code)) return { error }

  // KernelRuntime trims the submitted fragment before handing it to Jupyter.
  const executed = code.trim()
  const lineStart = from + code.length - code.trimStart().length
  const lines = executed.split('\n')
  const trace = stripAnsi((error.traceback.join('\n') + '\n' + error.evalue).slice(0, 65_536))
  const relative = (run.language === 'python' ? pythonErrorLine(trace, lines) : rErrorLine(trace, lines)) ??
    (lines.filter(line => line.trim()).length === 1 ? lines.findIndex(line => line.trim()) + 1 : undefined)
  if (!relative || relative > lines.length) return { error }
  const line = document.slice(0, lineStart).split('\n').length + relative - 1
  return { error, line }
}
