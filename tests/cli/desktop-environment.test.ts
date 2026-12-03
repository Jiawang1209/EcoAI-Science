import { afterEach, expect, it, vi } from 'vitest'
import { EventEmitter } from 'node:events'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtempSync, readFileSync, existsSync, rmSync, writeFileSync, symlinkSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { DesktopCliHost } from '../../src/cli/desktop-host.js'

const platform = vi.hoisted(() => ({ separator: ':', fakeWindowsServer: false }))
vi.mock('node:path', async original => ({
  ...await original<typeof import('node:path')>(),
  get delimiter() { return platform.separator },
}))
vi.mock('node:net', async original => {
  const actual = await original<typeof import('node:net')>()
  return { ...actual, createServer: (...args: Parameters<typeof actual.createServer>) => {
    if (!platform.fakeWindowsServer) return actual.createServer(...args)
    // Exercise Windows file generation without binding a fake named pipe on macOS.
    return Object.assign(new EventEmitter(), {
      listen: (_path: string, ready: () => void) => queueMicrotask(ready),
      close: (closed: () => void) => closed(),
    })
  } }
})
const run = promisify(execFile)
const nativePlatform = process.platform
const nativeProcess = process
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); platform.separator = ':'; platform.fakeWindowsServer = false })
const hostAt = (root: string, executable = process.execPath, entry = join(root, 'unused.cjs')) => new DesktopCliHost({
  entry, executable, descriptor: join(root, 'discovery.json'), launch: async () => {},
  open: async () => { throw new Error('This fixture does not open an agent') },
})

it.each([
  [':', '/opt/My Tools/bin:/usr/bin:/bin'],
  [';', 'C:\\Program Files\\Tools;D:\\research\\bin;C:\\Windows\\System32'],
])('prepends a distinct shim directory using the platform delimiter %s', async (separator, inherited) => {
  platform.separator = separator
  vi.stubEnv('PATH', inherited)
  const root = mkdtempSync(join(tmpdir(), 'ecoai-cli-env-')), host = hostAt(root)
  let shimRoot: string | undefined
  try {
    const env = await host.environment('terminal-owned')
    shimRoot = dirname(env.DAWN_CLI_DESCRIPTOR!)
    expect(env.PATH).toBe(shimRoot + separator + inherited)
    expect(env.PATH!.slice(shimRoot.length + separator.length)).toBe(inherited)
    expect(env.DAWN_TERMINAL_ID).toBe('terminal-owned')
    const descriptor = JSON.parse(readFileSync(env.DAWN_CLI_DESCRIPTOR!, 'utf8'))
    expect(descriptor).toMatchObject({ version: 1, token: expect.stringMatching(/^[a-f0-9]{64}$/) })
  } finally { await host.dispose(); rmSync(root, { recursive: true, force: true }) }
  expect(existsSync(shimRoot!)).toBe(false)
  expect(existsSync(root)).toBe(false)
  await expect(host.environment('late')).rejects.toThrow(/关闭/)
})

it.skipIf(nativePlatform === 'win32')('actually resolves both aliases on PATH with quoted executable/entry paths and intact arguments', async () => {
  const root = mkdtempSync(join(tmpdir(), "ecoai cli '入口-"))
  const executable = join(root, "node '便携"), entry = join(root, "entry '分析.cjs")
  let host: DesktopCliHost | undefined, shimRoot: string | undefined
  try {
    symlinkSync(process.execPath, executable)
    writeFileSync(entry, 'console.log(JSON.stringify({args:process.argv.slice(2),node:process.env.ELECTRON_RUN_AS_NODE,terminal:process.env.DAWN_TERMINAL_ID}))')
    vi.stubEnv('PATH', '/usr/bin:/bin')
    host = hostAt(root, executable, entry)
    const env = await host.environment('owned-aliases')
    shimRoot = dirname(env.DAWN_CLI_DESCRIPTOR!)
    for (const alias of ['ecoai', 'dawn']) {
      const args = ['', 'two words', "quote'\"", '中文😀', '--resume', 'session-123']
      const result = await run('/bin/sh', ['-c', alias + ' "$@"', 'fixture', ...args], {
        cwd: root, env: { ...process.env, ...env }, timeout: 10000,
      })
      expect(result.stderr).toBe('')
      expect(JSON.parse(result.stdout)).toEqual({ args, node: '1', terminal: 'owned-aliases' })
    }
  } finally { await host?.dispose(); rmSync(root, { recursive: true, force: true }) }
  expect(existsSync(shimRoot!)).toBe(false)
})

it('retains both Windows .cmd aliases and unchanged argument forwarding', async () => {
  platform.separator = ';'; platform.fakeWindowsServer = true
  vi.stubGlobal('process', { ...nativeProcess, platform: 'win32' })
  vi.stubEnv('PATH', 'C:\\Windows\\System32')
  const root = mkdtempSync(join(tmpdir(), 'ecoai-cli-cmd-'))
  const host = hostAt(root, 'C:\\Program Files\\EcoAI\\EcoAI.exe', 'C:\\科研\\EcoAI CLI\\index.js')
  let shimRoot: string | undefined
  try {
    const env = await host.environment('windows-owned')
    shimRoot = dirname(env.DAWN_CLI_DESCRIPTOR!)
    const primary = readFileSync(join(shimRoot, 'ecoai.cmd'), 'utf8')
    expect(primary).toBe(readFileSync(join(shimRoot, 'dawn.cmd'), 'utf8'))
    expect(primary).toContain('set ELECTRON_RUN_AS_NODE=1\r\n')
    expect(primary).toContain('"C:\\Program Files\\EcoAI\\EcoAI.exe" "C:\\科研\\EcoAI CLI\\index.js" %*\r\n')
    expect(JSON.parse(readFileSync(env.DAWN_CLI_DESCRIPTOR!, 'utf8')).socket).toMatch(/^\\\\\.\\pipe\\dawn-cli-/)
    expect(env.PATH).toBe(shimRoot + ';C:\\Windows\\System32')
  } finally { await host.dispose(); rmSync(root, { recursive: true, force: true }) }
  expect(existsSync(shimRoot!)).toBe(false)
})
