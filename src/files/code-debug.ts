import { realpath } from 'node:fs/promises'
import { extname, isAbsolute, relative, resolve, sep } from 'node:path'
import type { CodeDebugInput, CodeDebugResult } from '../protocol/code-debug.js'
import { readLocalCodeDocument } from './code-document.js'
import { startFramedProcess } from './framed-process.js'

type Packet = Record<string, unknown>
type Start = Extract<CodeDebugInput, { action: 'start' }>
type Control = Exclude<CodeDebugInput, Start>['action']

export class CodeDebugError extends Error {
  constructor(readonly reason: 'closing' | 'busy' | 'outside' | 'changed' | 'stopped' | 'missing') {
    super(reason)
  }
}


function workspacePath(root: string, path: string): string | undefined {
  const child = relative(root, path)
  if (!child || isAbsolute(child) || child === '..' || child.startsWith('..' + sep)) return undefined
  return child.split(sep).join('/')
}

function startDebug(root: string, path: string, executable: string, lines: number[]) {
  const snapshot: CodeDebugResult = { state: 'starting', frames: [], locals: [], output: '' }
  const pending = new Map<number, { resolve: (body: unknown) => void; reject: (error: Error) => void; timer: NodeJS.Timeout }>()
  let seq = 0
  let threadId = 0
  let ending = false
  let pauseGeneration = 0
  let resolveClosed!: () => void
  const closed = new Promise<void>(resolve => { resolveClosed = resolve })
  const append = (text: string) => { snapshot.output = (snapshot.output + text).slice(-6000) }
  const transport = startFramedProcess(executable, ['-I', '-B', '-m', 'debugpy.adapter'], receive, error => {
    for (const call of pending.values()) {
      clearTimeout(call.timer)
      call.reject(error)
    }
    pending.clear()
    if (!ending) {
      ending = true
      snapshot.state = 'failed'
      append(error.message)
    }
    resolveClosed()
  })

  function request<T = unknown>(command: string, args: Packet): Promise<T> {
    return new Promise((resolve, reject) => {
      const id = ++seq
      const timer = setTimeout(() => {
        pending.delete(id)
        reject(new Error('Debug adapter did not respond to ' + command))
      }, 12_000).unref()
      pending.set(id, { resolve: body => resolve(body as T), reject, timer })
      try {
        transport.send({ type: 'request', seq: id, command, arguments: args })
      } catch (error) {
        clearTimeout(timer)
        pending.delete(id)
        reject(error)
      }
    })
  }

  function finish(state: 'finished' | 'failed', error?: unknown) {
    if (ending) return closed
    ending = true
    Object.assign(snapshot, { state, frames: [], locals: [] })
    if (error) append(error instanceof Error ? error.message : String(error))
    const deadline = setTimeout(() => transport.close(), 2_000).unref()
    void request('disconnect', { terminateDebuggee: true })
      .catch(() => undefined)
      .finally(() => {
        clearTimeout(deadline)
        transport.close()
      })
    return closed
  }

  async function configure() {
    const result = await request<{ breakpoints: Array<{ verified: boolean }> }>('setBreakpoints', {
      source: { path }, breakpoints: lines.map(line => ({ line })),
    })
    if (result.breakpoints.some(breakpoint => !breakpoint.verified)) throw new Error('Could not set a breakpoint on the selected line')
    if (ending) return
    snapshot.state = 'running'
    await request('configurationDone', {})
  }

  async function inspect(thread: number, generation: number) {
    const { stackFrames } = await request<{
      stackFrames: Array<{ id: number; line: number; name: string; source?: { path?: string } }>
    }>('stackTrace', { threadId: thread, levels: 12 })
    const first = stackFrames[0]
    if (!first) throw new Error('The debugger did not return a paused location')
    const { scopes } = await request<{ scopes: Array<{ name: string; variablesReference: number }> }>('scopes', { frameId: first.id })
    const local = scopes.find(scope => scope.name === 'Locals')
    const { variables } = local ? await request<{ variables: Array<{ name: string; value: string }> }>('variables', {
      variablesReference: local.variablesReference, count: 50,
    }) : { variables: [] }
    if (ending || generation !== pauseGeneration) return
    snapshot.frames = stackFrames.slice(0, 12).map(frame => {
      const source = frame.source?.path
      const relativePath = source && isAbsolute(source) ? workspacePath(root, source) : undefined
      return { name: frame.name.slice(0, 160), line: Math.max(1, frame.line), current: source === path, ...(relativePath && { path: relativePath }) }
    })
    snapshot.locals = variables.slice(0, 50).map(variable => ({ name: variable.name.slice(0, 160), value: variable.value.slice(0, 240) }))
    snapshot.state = 'paused'
  }

  function receive(packet: Packet) {
    if (packet.type === 'response' && typeof packet.request_seq === 'number') {
      const call = pending.get(packet.request_seq)
      if (!call) return
      pending.delete(packet.request_seq)
      clearTimeout(call.timer)
      if (packet.success === true) call.resolve(packet.body ?? {})
      else call.reject(new Error(typeof packet.message === 'string' ? packet.message : 'Debug adapter rejected a request'))
    }
    if (packet.type !== 'event') return
    const body = (packet.body ?? {}) as Packet
    if (packet.event === 'output' && (body.category === 'stdout' || body.category === 'stderr') && typeof body.output === 'string') append(body.output)
    if (ending) return
    if (packet.event === 'initialized') void configure().catch(error => finish('failed', error))
    if (packet.event === 'terminated') void finish('finished')
    if (packet.event === 'continued') {
      pauseGeneration++
      Object.assign(snapshot, { state: 'running', frames: [], locals: [] })
    }
    if (packet.event === 'stopped' && typeof body.threadId === 'number') {
      threadId = body.threadId
      void inspect(threadId, ++pauseGeneration).catch(error => finish('failed', error))
    }
  }

  void request('initialize', {
    adapterID: 'debugpy', clientID: 'ecoai', linesStartAt1: true, columnsStartAt1: true,
    pathFormat: 'path', supportsRunInTerminalRequest: false,
  }).then(async () => {
    if (ending) return
    await request('launch', {
      name: 'EcoAI Python', type: 'debugpy', request: 'launch', program: path, cwd: root,
      python: [executable], console: 'internalConsole', redirectOutput: true,
      stopOnEntry: !lines.length, justMyCode: true,
    })
  }).catch(error => finish('failed', error))

  const result = (): CodeDebugResult => ({ ...snapshot })
  return {
    result,
    stop: () => finish('finished'),
    async control(action: Control) {
      if (action === 'stop') await finish('finished')
      else if (snapshot.state === 'paused' && action !== 'state') {
        Object.assign(snapshot, { state: 'running', frames: [], locals: [] })
        try { await request(action, { threadId }) } catch (error) { await finish('failed', error) }
      }
      return result()
    },
  }
}

type Job = {
  ticket: string
  timer: NodeJS.Timeout
  debug?: ReturnType<typeof startDebug>
}

export function createCodeDebugSessions() {
  const jobs = new Map<string, Job>()
  let closed = false
  const stop = async (sessionId: string) => {
    const job = jobs.get(sessionId)
    if (!job) return
    clearTimeout(job.timer)
    await job.debug?.stop()
    if (jobs.get(sessionId) === job) jobs.delete(sessionId)
  }
  const arm = (sessionId: string) => setTimeout(() => { void stop(sessionId) }, 60_000).unref()

  return {
    get busy() { return jobs.size > 0 },
    stop,
    async close() {
      closed = true
      await Promise.all([...jobs.keys()].map(stop))
    },
    async start(request: Start, workspace: string, executable: string): Promise<CodeDebugResult> {
      if (closed) throw new CodeDebugError('closing')
      if (jobs.has(request.sessionId)) throw new CodeDebugError('busy')
      const job: Job = { ticket: request.ticket, timer: arm(request.sessionId) }
      jobs.set(request.sessionId, job)
      try {
        const root = await realpath(workspace)
        const file = await realpath(resolve(root, request.path))
        if (!workspacePath(root, file) || extname(file).toLowerCase() !== '.py') {
          throw new CodeDebugError('outside')
        }
        const { version } = await readLocalCodeDocument(root, file)
        if (version !== request.version) throw new CodeDebugError('changed')
        if (jobs.get(request.sessionId) !== job || closed) throw new CodeDebugError('stopped')
        job.debug = startDebug(root, file, executable, [...new Set(request.breakpoints)])
        return job.debug.result()
      } catch (error) {
        if (jobs.get(request.sessionId) === job) await stop(request.sessionId)
        throw error
      }
    },
    async control(request: Exclude<CodeDebugInput, Start>): Promise<CodeDebugResult> {
      const job = jobs.get(request.sessionId)
      if (job?.ticket !== request.ticket) throw new CodeDebugError('missing')
      if (!job.debug) {
        if (request.action !== 'stop') return { state: 'starting', frames: [], locals: [], output: '' }
        await stop(request.sessionId)
        return { state: 'finished', frames: [], locals: [], output: '' }
      }
      clearTimeout(job.timer)
      job.timer = arm(request.sessionId)
      const result = await job.debug.control(request.action)
      if (result.state === 'finished' || result.state === 'failed') await stop(request.sessionId)
      return result
    },
  }
}
