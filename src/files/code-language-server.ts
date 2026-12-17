import { constants } from 'node:fs'
import { access, realpath } from 'node:fs/promises'
import { delimiter, dirname, extname, isAbsolute, join, relative, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { z } from 'zod'
import type { CodeAnalysisInput, CodeAnalysisPoint, CodeAnalysisResult } from '../protocol/code-analysis.js'
import { FramedProcessExit, startFramedProcess } from './framed-process.js'

type Packet = Record<string, unknown>
const requestTimeout = 15_000
const diagnosticTimeout = { python: 2_500, R: 8_000 }
const record = z.record(z.string(), z.unknown())
const range = z.object({ start: z.object({ line: z.int().nonnegative().max(Number.MAX_SAFE_INTEGER - 1), character: z.int().nonnegative() }) })
const location = z.union([
  z.object({ uri: z.string(), range }),
  z.object({ targetUri: z.string(), targetSelectionRange: range }),
])
const diagnostic = z.object({ range, message: z.string() })
type Failure = 'missing' | 'timeout' | 'protocol'

export class CodeLanguageServerError extends Error {
  constructor(readonly reason: Failure) {
    super(reason)
  }
}

async function pythonServer(interpreter: string) {
  const dirs = (process.env.PATH ?? '').split(delimiter).filter(isAbsolute)
  if (isAbsolute(interpreter)) dirs.unshift(dirname(interpreter))
  const extension = process.platform === 'win32' ? '.exe' : ''
  for (const directory of new Set(dirs)) {
    for (const [program, engine] of [['basedpyright-langserver', 'basedpyright'], ['pyright-langserver', 'Pyright']] as const) {
      const executable = join(directory, program + extension)
      try {
        await access(executable, constants.X_OK)
        return { executable, engine, args: ['--stdio'] }
      } catch { /* Check the next installation. */ }
    }
  }
  throw new CodeLanguageServerError('missing')
}

function items(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function hoverText(value: unknown): string {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.slice(0, 10).map(item =>
    typeof item === 'string' ? item : String(record.safeParse(item).data?.value ?? '')
  ).join('\n')
  const text = record.safeParse(value).data?.value
  return typeof text === 'string' ? text : ''
}

export async function analyzeWithLanguageServer(
  root: string,
  file: string,
  input: CodeAnalysisInput,
  interpreter: string,
): Promise<CodeAnalysisResult> {
  const isR = input.language === 'R'
  const server = isR ? {
    executable: interpreter,
    engine: 'R languageserver',
    args: ['--vanilla', '--slave', '-e', 'if (!requireNamespace("languageserver", quietly=TRUE)) quit(status=42L); languageserver::run()'],
  } : await pythonServer(interpreter)
  const uri = pathToFileURL(file).href
  const rootUri = pathToFileURL(root).href
  const folder = { uri: rootUri, name: 'Workspace' }
  const python = { pythonPath: interpreter, analysis: { diagnosticMode: 'openFilesOnly' } }
  const settings = { python, pyright: { disableLanguageServices: false }, basedpyright: { analysis: python.analysis } }
  const config = z.object({ items: z.array(z.object({ section: z.string().optional() })).max(100) })
  const pushDiagnostics = z.object({ uri: z.string(), version: z.number().nullish(), diagnostics: z.array(z.unknown()) })
  const pending = new Map<number, { resolve: (data: unknown) => void; reject: (error: Error) => void }>()
  let diagnostics: unknown[] | undefined
  let releaseDiagnostics: (() => void) | undefined
  const diagnosticReady = new Promise<void>(resolve => { releaseDiagnostics = resolve })
  let nextId = 0
  let failure: Error | undefined

  const transport = startFramedProcess(server.executable, server.args, receive, error => {
    // R signals a missing package with its dedicated exit status.
    failure = isR && error instanceof FramedProcessExit && error.code === 42 ? new CodeLanguageServerError('missing') : error
    for (const call of pending.values()) call.reject(failure)
    pending.clear()
    releaseDiagnostics?.()
  })

  function receive(packet: Packet) {
    if (packet.jsonrpc !== '2.0') return
    if (typeof packet.method === 'string') {
      if (packet.method === 'textDocument/publishDiagnostics') {
        const valid = pushDiagnostics.safeParse(packet.params)
        if (valid.success && valid.data.uri === uri && (valid.data.version == null || valid.data.version === 1)) {
          diagnostics = valid.data.diagnostics
          releaseDiagnostics?.()
        }
      }
      if (typeof packet.id !== 'number' && typeof packet.id !== 'string') return
      const response = { jsonrpc: '2.0', id: packet.id }
      if (packet.method === 'workspace/configuration') {
        const items = config.safeParse(packet.params).data?.items ?? []
        transport.send({ ...response, result: items.map(item => {
          if (!item.section) return settings
          return Object.prototype.hasOwnProperty.call(settings, item.section) ? settings[item.section as keyof typeof settings] : null
        }) })
      } else if (packet.method === 'workspace/workspaceFolders') {
        transport.send({ ...response, result: [folder] })
      } else if (packet.method === 'workspace/applyEdit') {
        transport.send({ ...response, result: { applied: false } })
      } else if (packet.method === 'client/registerCapability' || packet.method === 'client/unregisterCapability' || packet.method === 'window/workDoneProgress/create') {
        transport.send({ ...response, result: null })
      } else {
        transport.send({ ...response, error: { code: -32601, message: 'Method not supported' } })
      }
    } else if (typeof packet.id === 'number') {
      const call = pending.get(packet.id)
      pending.delete(packet.id)
      if (packet.error) call?.reject(new CodeLanguageServerError('protocol'))
      else call?.resolve(packet.result)
    }
  }

  const call = (method: string, params: Packet = {}) => new Promise<unknown>((resolve, reject) => {
    if (failure) { reject(failure); return }
    const id = ++nextId
    pending.set(id, { resolve, reject })
    try { transport.send({ jsonrpc: '2.0', id, method, params }) }
    catch (error) { pending.delete(id); reject(error) }
  })
  const notify = (method: string, params?: Packet) => transport.send({ jsonrpc: '2.0', method, ...(params && { params }) })
  const extensions = isR ? ['.r'] : ['.py', '.pyi', '.pyw']
  const currentLines = input.text.split(/\r\n|\r|\n/)
  const position = (start: { line: number; character: number }, label: string): CodeAnalysisPoint => ({
    line: start.line + 1, column: start.character, label: label.slice(0, 500),
  })
  const canonicalPaths = new Map<string, Promise<string | undefined>>()
  function targetPath(target: string) {
    if (!canonicalPaths.has(target)) canonicalPaths.set(target, (async () => {
      try {
        const canonical = await realpath(fileURLToPath(target))
        const local = relative(root, canonical)
        if (!local || local.length > 4096 || local === '..' || local.startsWith('..' + sep) || isAbsolute(local) ||
          !extensions.includes(extname(canonical).toLowerCase())) return undefined
        return canonical
      } catch { return undefined }
    })())
    return canonicalPaths.get(target)!
  }
  async function locations(value: unknown, limit: number): Promise<CodeAnalysisPoint[]> {
    const entries = Array.isArray(value) ? value : value ? [value] : []
    const points = await Promise.all(entries.slice(0, limit).map(async entry => {
      const decoded = location.safeParse(entry)
      if (!decoded.success) return undefined
      const hit = decoded.data
      const target = 'targetUri' in hit ? hit.targetUri : hit.uri
      const canonical = target === uri ? file : await targetPath(target)
      if (!canonical) return undefined
      const start = ('targetSelectionRange' in hit ? hit.targetSelectionRange : hit.range).start
      if (canonical === file) return position(start, '')
      return { ...position(start, ''), path: relative(root, canonical).split(sep).join('/') }
    }))
    return points.filter(point => point !== undefined)
  }

  const deadline = setTimeout(() => transport.close(new CodeLanguageServerError('timeout')), requestTimeout).unref()
  try {
    const initialized = await call('initialize', {
      processId: process.pid, rootUri, rootPath: root, workspaceFolders: [folder],
      capabilities: { general: { positionEncodings: ['utf-16'] }, workspace: { configuration: true, workspaceFolders: true } },
    })
    const capabilities = record.safeParse(record.safeParse(initialized).data?.capabilities).data ?? {}
    if (capabilities.positionEncoding && capabilities.positionEncoding !== 'utf-16') throw new CodeLanguageServerError('protocol')
    notify('initialized', {})
    notify('workspace/didChangeConfiguration', { settings })
    const textDocument = { uri }
    notify('textDocument/didOpen', { textDocument: { ...textDocument, languageId: isR ? 'r' : 'python', version: 1, text: input.text } })
    const line = Math.min(input.line, currentLines.length) - 1
    const params = { textDocument, position: { line, character: Math.min(input.column, currentLines[line]!.length) } }
    const query = (capability: string, method: string, args: Packet = params) =>
      capabilities[capability] ? call(method, args).catch(() => undefined) : Promise.resolve(undefined)
    const [definitions, references, hover, signature, completions, pulled] = await Promise.all([
      query('definitionProvider', 'textDocument/definition'),
      query('referencesProvider', 'textDocument/references', { ...params, context: { includeDeclaration: true } }),
      query('hoverProvider', 'textDocument/hover'),
      query('signatureHelpProvider', 'textDocument/signatureHelp'),
      query('completionProvider', 'textDocument/completion'),
      query('diagnosticProvider', 'textDocument/diagnostic', { textDocument }),
    ])
    const reported = record.safeParse(pulled).data?.items
    if (Array.isArray(reported)) diagnostics = reported
    if (!diagnostics && !failure) {
      // Push diagnostics can arrive shortly after the position queries complete.
      let timer: ReturnType<typeof setTimeout> | undefined
      await Promise.race([diagnosticReady, new Promise<void>(resolve => { timer = setTimeout(resolve, diagnosticTimeout[input.language]) })])
      clearTimeout(timer)
    }
    if (failure) throw failure
    const [resolvedDefinitions, resolvedReferences] = await Promise.all([locations(definitions, 100), locations(references, 200)])
    const candidates = Array.isArray(completions) ? completions : items(record.safeParse(completions).data?.items)
    const labels = candidates.slice(0, 100).map(item => record.safeParse(item).data?.label)
    const signatures = items(record.safeParse(signature).data?.signatures)
    const signatureLabel = record.safeParse(signatures[0]).data?.label
    return {
      engine: server.engine,
      documentation: hoverText(record.safeParse(hover).data?.contents).slice(0, 1500),
      signature: typeof signatureLabel === 'string' ? signatureLabel.slice(0, 512) : '',
      completions: [...new Set(labels.filter((label): label is string => typeof label === 'string' && label.length > 0 && label.length <= 128))],
      diagnosticsReported: diagnostics !== undefined,
      issues: (diagnostics ?? []).slice(0, 100).flatMap(item => {
        const parsed = diagnostic.safeParse(item)
        return parsed.success ? [position(parsed.data.range.start, parsed.data.message)] : []
      }),
      definitions: resolvedDefinitions,
      references: resolvedReferences,
    }
  } catch (error) {
    if (error instanceof CodeLanguageServerError) throw error
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') throw new CodeLanguageServerError('missing')
    throw new CodeLanguageServerError('protocol')
  } finally {
    clearTimeout(deadline)
    transport.close()
  }
}
