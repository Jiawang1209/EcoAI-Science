/** One real kernel in a private environment; parent IPC releases concurrent starts together. */
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const [language, executable, parentRoot] = process.argv.slice(2)
if (!executable || !parentRoot || (language !== 'python' && language !== 'R')) throw new Error('Expected language, explicit interpreter, owned parent root')
const root = mkdtempSync(join(parentRoot, 'kernel-'))
const send = (message: unknown) => new Promise<void>((resolve, reject) => process.send!(message as object, error => error ? reject(error) : resolve()))
let channel: Awaited<ReturnType<typeof import('../../src/kernel/channel.js').launchKernelChannel>> | undefined
let timer: ReturnType<typeof setTimeout> | undefined
let outcome: Record<string, unknown>
let text = ''
const seen: Record<string, number> = {}, kernelErrors: unknown[] = []
try {
  for (const [name, directory] of Object.entries({
    JUPYTER_RUNTIME_DIR: 'runtime', JUPYTER_CONFIG_DIR: 'config', JUPYTER_DATA_DIR: 'data', IPYTHONDIR: 'ipython',
    XDG_CONFIG_HOME: 'xdg-config', XDG_CACHE_HOME: 'cache', XDG_DATA_HOME: 'xdg-data', XDG_RUNTIME_DIR: 'xdg-runtime',
    MPLCONFIGDIR: 'matplotlib', TMPDIR: 'tmp', R_LIBS_USER: 'r-libs',
  })) { const path = join(root, directory); mkdirSync(path, { mode: 0o700 }); process.env[name] = path }
  const empty = join(root, 'empty-profile'); writeFileSync(empty, '')
  for (const name of ['R_PROFILE', 'R_PROFILE_USER', 'R_ENVIRON', 'R_ENVIRON_USER', 'R_HISTFILE', 'PYTHONSTARTUP']) process.env[name] = empty
  await send({ kind: 'prepared', workerPid: process.pid, root })
  await new Promise<void>(resolve => process.once('message', message => { if (message === 'go') resolve(); else throw new Error('Expected start barrier') }))
  const startedAt = Date.now()
  const { launchKernelChannel } = await import('../../src/kernel/channel.js')
  const { executeRequest } = await import('@nteract/messaging')
  channel = await launchKernelChannel({ interpreter: { language, path: executable }, cwd: root, handshakeTimeoutMs: 15000 })
  let ready!: () => void
  const output = new Promise<void>((resolve, reject) => { ready = resolve; timer = setTimeout(() => reject(new Error('Missing real kernel output')), 15000) })
  void output.catch(() => {})
  channel.on('*', event => { const type = event.message.header.msg_type; seen[type] = (seen[type] ?? 0) + 1 })
  channel.on('error', event => { kernelErrors.push(event.message.content) })
  channel.on('stream', event => { text += String(event.message.content.text ?? ''); if (/OWNED_KERNEL_OK\s+\d+\s+42/.test(text)) ready() })
  const code = language === 'R' ? "cat('OWNED_KERNEL_OK', Sys.getpid(), 40 + 2, '\\n')" : "import os; print('OWNED_KERNEL_OK', os.getpid(), 40 + 2, flush=True)"
  const reply = await channel.request(executeRequest(code) as unknown as import('../../src/kernel/types.js').JupyterMessage, { timeoutMs: 15000 })
  if (reply.message.content.status !== 'ok') throw new Error('Real execute reply was not ok: ' + JSON.stringify(reply.message.content))
  await output
  const kernelPid = Number(text.match(/OWNED_KERNEL_OK\s+(\d+)\s+42/)![1])
  const info = channel.连接信息
  outcome = { kind: 'result', language, executable, workerPid: process.pid, kernelPid, startedAt, finishedAt: Date.now(), text, seen, kernelErrors,
    instance: channel.kernelInstanceId, ports: ['shell_port', 'control_port', 'stdin_port', 'iopub_port', 'hb_port'].map(name => info[name as keyof typeof info]) }
} catch (error) { process.exitCode = 1; outcome = { kind: 'failure', workerPid: process.pid, error: String(error), text, seen, kernelErrors } }
finally {
  clearTimeout(timer)
  try { await channel?.close() } finally { rmSync(root, { recursive: true, force: true }) }
}
await send({ ...outcome!, root, rootExists: existsSync(root) })
process.disconnect?.()
