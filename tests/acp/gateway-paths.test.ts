import { afterEach, describe, expect, it, vi } from 'vitest'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, rmdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { Server } from 'node:net'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { 开网关, 网关地址, type 网关句柄 } from '../../src/acp/gateway.js'

const roots: string[] = [], gateways: 网关句柄[] = [], clients: Client[] = []
const privateRoots = new Set<string>(), ownFiles: string[] = []
const root = () => { const path = mkdtempSync('/tmp/ecoai-gateway-tests-'); roots.push(path); return path }
const start = (runtimeDir?: string) => {
  const gateway = 开网关({ ...(runtimeDir ? { runtimeDir } : {}),
    工具们: () => [{ name: 'owned_echo', description: 'owned fixture', schema: { type: 'object' } }],
    调用: async session => ({ 文本: session }),
  })
  gateways.push(gateway)
  const directory = dirname(gateway.地址.path)
  if (directory.startsWith('/tmp/dawn-gw-')) privateRoots.add(directory)
  return gateway
}
const connect = async (gateway: 网关句柄, session: string) => {
  const client = new Client({ name: 'owned-path-fixture', version: '0' }, { capabilities: {} })
  clients.push(client)
  await client.connect(new StdioClientTransport({ command: process.execPath,
    args: [join(import.meta.dirname, '../../scripts/dawn-mcp-server.mjs')],
    env: { ...process.env as Record<string, string>, DAWN_GATEWAY_PATH: gateway.地址.path, DAWN_GATEWAY_TOKEN: gateway.地址.token, DAWN_SESSION_ID: session },
  }))
  return client
}
afterEach(async () => {
  try {
    for (const client of clients.splice(0).reverse()) await client.close()
    for (const gateway of gateways.splice(0).reverse()) { try { gateway.关掉() } catch { /* Old implementation may fail cleanup during red. */ } }
    await new Promise(resolve => setImmediate(resolve))
    for (const file of ownFiles.splice(0)) rmSync(file, { force: true })
    for (const directory of privateRoots) {
      try { rmdirSync(directory) } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error }
    }
  } finally {
    privateRoots.clear()
    for (const path of roots.splice(0)) rmSync(path, { recursive: true, force: true })
    vi.restoreAllMocks(); vi.unstubAllEnvs()
  }
})

describe.skipIf(process.platform === 'win32')('POSIX private gateway paths', () => {
  it.each(['ascii', 'unicode', 'TMPDIR'])('connects two distinct authenticated real MCP endpoints for a long %s root', async kind => {
    const requested = join(root(), kind === 'ascii' ? 'x'.repeat(110) : '研'.repeat(24))
    if (kind === 'TMPDIR') vi.stubEnv('TMPDIR', requested)
    const expected = kind === 'TMPDIR' ? join(requested, 'dawn-gateway') : requested
    const oldPath = 网关地址('a'.repeat(16), expected)
    expect(Buffer.byteLength(oldPath)).toBeGreaterThan(103)
    if (kind === 'unicode') expect(oldPath.length).toBeLessThan(103)
    const first = start(kind === 'TMPDIR' ? undefined : requested)
    const second = start(kind === 'TMPDIR' ? undefined : requested)
    expect(Buffer.byteLength(first.地址.path)).toBeLessThanOrEqual(103)
    expect(dirname(first.地址.path)).not.toBe(expected)
    expect(dirname(first.地址.path)).not.toBe(dirname(second.地址.path))
    expect(statSync(dirname(first.地址.path)).mode & 0o777).toBe(0o700)
    const a = await connect(first, 'owned-session-a'), b = await connect(second, 'owned-session-b')
    expect(statSync(first.地址.path).mode & 0o777).toBe(0o600)
    expect((await a.callTool({ name: 'owned_echo', arguments: {} })).content).toEqual([{ type: 'text', text: 'owned-session-a' }])
    expect((await b.callTool({ name: 'owned_echo', arguments: {} })).content).toEqual([{ type: 'text', text: 'owned-session-b' }])
    const directories = [dirname(first.地址.path), dirname(second.地址.path)]
    await a.close(); await b.close(); first.关掉(); second.关掉()
    await vi.waitFor(() => expect(directories.some(existsSync)).toBe(false))
  })

  it('keeps the caller directory at the exact 103-byte boundary and preserves its files', async () => {
    const parent = root(), directory = join(parent, 'x'.repeat(103 - Buffer.byteLength(parent) - 23))
    expect(Buffer.byteLength(网关地址('a'.repeat(16), directory))).toBe(103)
    mkdirSync(directory)
    const marker = join(directory, 'keep.txt'); writeFileSync(marker, 'caller-owned')
    const gateway = start(directory), client = await connect(gateway, 'boundary')
    expect(dirname(gateway.地址.path)).toBe(directory)
    expect((await client.listTools()).tools[0]?.name).toBe('owned_echo')
    await client.close(); gateway.关掉()
    await vi.waitFor(() => expect(existsSync(gateway.地址.path)).toBe(false))
    expect(readFileSync(marker, 'utf8')).toBe('caller-owned')
  })

  it('closes the native server once when close is requested repeatedly', async () => {
    const close = vi.spyOn(Server.prototype, 'close')
    const gateway = start(join(root(), 'x'.repeat(110)))
    await vi.waitFor(() => expect(existsSync(gateway.地址.path)).toBe(true))
    gateway.关掉(); gateway.关掉()
    expect(close).toHaveBeenCalledTimes(1)
    await vi.waitFor(() => expect(existsSync(dirname(gateway.地址.path))).toBe(false))
  })

  it('waits for an active real MCP connection before removing its private directory', async () => {
    const gateway = start(join(root(), 'x'.repeat(110))), client = await connect(gateway, 'draining')
    const directory = dirname(gateway.地址.path)
    gateway.关掉(); gateway.关掉()
    expect(existsSync(directory)).toBe(true)
    expect((await client.callTool({ name: 'owned_echo', arguments: {} })).content).toEqual([{ type: 'text', text: 'draining' }])
    await client.close()
    await vi.waitFor(() => expect(existsSync(directory)).toBe(false))
  })

  it('removes an empty owned fallback after an asynchronous listen error', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(Server.prototype, 'listen').mockImplementationOnce(function (this: Server) {
      queueMicrotask(() => this.emit('error', new Error('owned bind failure')))
      return this
    })
    const gateway = start(join(root(), 'x'.repeat(110))), directory = dirname(gateway.地址.path)
    expect(existsSync(directory)).toBe(true)
    await vi.waitFor(() => expect(existsSync(directory)).toBe(false))
    expect(error).toHaveBeenCalledWith('[网关] 起不来：', 'owned bind failure')
    expect(() => { gateway.关掉(); gateway.关掉() }).not.toThrow()
  })

  it('retains unexpected contents rather than recursively deleting its fallback directory', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const gateway = start(join(root(), 'x'.repeat(110))), client = await connect(gateway, 'keep-file')
    const directory = dirname(gateway.地址.path), marker = join(directory, 'retained.txt')
    ownFiles.push(marker); writeFileSync(marker, 'retain unexpected file')
    await client.close(); gateway.关掉()
    await vi.waitFor(() => expect(error).toHaveBeenCalledWith('[网关] 清理私有目录失败：', expect.any(String)))
    expect(readFileSync(marker, 'utf8')).toBe('retain unexpected file')
  })
})
