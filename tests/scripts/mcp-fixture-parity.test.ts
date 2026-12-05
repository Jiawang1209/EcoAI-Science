import { afterEach, beforeEach, expect, it } from 'vitest'
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js'

const script = resolve('scripts/mcp-test-server.mjs')
const clients: Client[] = [], children: ChildProcess[] = [], pids: number[] = []
let root: string
beforeEach(() => { root = mkdtempSync(join(tmpdir(), 'ecoai-mcp-fixture-')) })
const alive = (pid: number) => { try { process.kill(pid, 0); return true } catch (error) { if ((error as NodeJS.ErrnoException).code === 'ESRCH') return false; throw error } }
function environment(port?: string) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key, value]) => value !== undefined && !key.startsWith('DAWN_') && !key.startsWith('ECOAI_') && !/API_KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL/i.test(key))) as Record<string, string>
  if (port !== undefined) env.DAWN_MCP_HTTP_PORT = port
  return env
}
afterEach(async () => {
  const failures: unknown[] = []
  for (const client of clients.splice(0).reverse()) { try { await client.close() } catch (error) { failures.push(error) } }
  for (const child of children.splice(0)) {
    if (child.exitCode !== null || child.signalCode !== null) continue
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      await new Promise<void>((resolve, reject) => {
        child.once('close', () => { clearTimeout(timer); resolve() })
        child.kill('SIGTERM')
        timer = setTimeout(() => { child.kill('SIGKILL'); reject(new Error('Owned MCP fixture required forced cleanup')) }, 2000)
      })
    } catch (error) { failures.push(error) } finally { clearTimeout(timer) }
  }
  try { await expect.poll(() => pids.filter(alive), { timeout: 3000 }).toEqual([]) } catch (error) { failures.push(error) }
  pids.splice(0)
  rmSync(root, { recursive: true, force: true })
  if (failures.length) throw new AggregateError(failures, 'MCP fixture cleanup failed')
})
async function stdio(port?: string) {
  const transport = new StdioClientTransport({ command: process.execPath, args: [script], cwd: root, env: environment(port), stderr: 'pipe' })
  const client = new Client({ name: 'fixture-parity', version: '1' }); clients.push(client)
  await client.connect(transport)
  expect(transport.pid).toBeGreaterThan(0); pids.push(transport.pid!)
  return client
}
async function largeCases(client: Client) {
  const result = await client.callTool({ name: 'search_cases', arguments: { query: 'large-case-cards' } }) as CallToolResult
  const first = result.content[0]
  if (first?.type !== 'text') throw new Error('Large fixture must retain its text result')
  const textCases = JSON.parse(first.text) as { case_id: string }[]
  expect(textCases).toHaveLength(42)
  expect(result.structuredContent?.result).toEqual(textCases)
  expect(textCases.slice(-2).map(item => item.case_id)).toEqual(['20251016-network-layout', '20250825-network-wgcna'])
}
async function multiCases(client: Client) {
  const result = await client.callTool({ name: 'search_cases', arguments: { query: 'multi-block-case-cards' } }) as CallToolResult
  expect(result.content).toHaveLength(2)
  expect(result.content[0]).toMatchObject({ type: 'text', text: expect.stringContaining('Non-JSON diagnostic') })
  expect(result.content[1]).toMatchObject({ type: 'text', text: expect.stringContaining('e2e-deseq2-full-id') })
  expect(result.structuredContent).toMatchObject({ matches: [{ case_id: '20251019-xacaaee-python-mantel-butterfly' }] })
}
it.each([undefined, '', '   '])('retains stdio and ordinary search when HTTP port is absent or blank: %s', async port => {
  const client = await stdio(port)
  expect(JSON.stringify(await client.callTool({ name: 'echo', arguments: { message: 'owned-stdio-echo' } }))).toContain('owned-stdio-echo')
  const result = await client.callTool({ name: 'search_cases', arguments: { query: 'guide-alpha' } }) as CallToolResult
  expect(result.structuredContent).toBeUndefined()
  expect(JSON.stringify(result.content)).toContain('20251017-e2e-alpha-diversity')
})
it('returns the same complete large case list in text and structured output over real stdio', async () => { await largeCases(await stdio()) })
it('retains the local multi-block diagnostic and distinct structured cases over real stdio', async () => { await multiCases(await stdio()) })
it('allocates and reports a real HTTP port for zero, then serves tools and gallery on that endpoint', async () => {
  const child = spawn(process.execPath, [script], { cwd: root, env: environment('0'), stdio: ['pipe', 'ignore', 'pipe'] }); children.push(child)
  expect(child.pid).toBeGreaterThan(0); pids.push(child.pid!)
  const port = await new Promise<number>((resolve, reject) => {
    let stderr = ''
    const timer = setTimeout(() => reject(new Error('Expected HTTP listening port for DAWN_MCP_HTTP_PORT=0')), 5000)
    child.once('error', error => { clearTimeout(timer); reject(error) })
    child.once('exit', () => { clearTimeout(timer); reject(new Error('Owned MCP fixture exited before HTTP listening')) })
    child.stderr!.on('data', bytes => {
      stderr += String(bytes)
      const match = /streamable HTTP.*?(\d+)\r?\n/.exec(stderr)
      if (match) { clearTimeout(timer); resolve(Number(match[1])) }
    })
  })
  expect(port).toBeGreaterThan(0)
  const endpoint = new URL('http://127.0.0.1:' + port + '/mcp')
  const client = new Client({ name: 'fixture-http-parity', version: '1' }); clients.push(client)
  await client.connect(new StreamableHTTPClientTransport(endpoint))
  expect(JSON.stringify(await client.callTool({ name: 'echo', arguments: { message: 'owned-http-echo' } }))).toContain('owned-http-echo')
  await largeCases(client); await multiCases(client)
  const image = await fetch(new URL('/gallery/asset/owned/figures/1.preview.png', endpoint))
  expect(image.headers.get('content-type')).toBe('image/png')
  expect(Buffer.from(await image.arrayBuffer()).subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
})
