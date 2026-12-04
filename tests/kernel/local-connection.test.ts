import { expect, it, vi } from 'vitest'
import { existsSync, readFileSync, rmSync, rmdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { Server, createServer } from 'node:net'
import { createLocalKernelConnection } from '../../src/kernel/local-connection.js'

it('reserves separate OS-selected port sets and writes private connection files', async () => {
  const connections = await Promise.all([createLocalKernelConnection(), createLocalKernelConnection()])
  try {
    const ports = connections.flatMap(connection => Object.entries(connection.config).filter(([name]) => name.endsWith('_port')).map(([, value]) => value))
    expect(new Set(ports).size).toBe(10)
    for (const connection of connections) {
      expect(JSON.parse(readFileSync(connection.connectionFile, 'utf8'))).toEqual(connection.config)
      expect(connection.config.key).toMatch(/^[a-f0-9]{64}$/)
      if (process.platform !== 'win32') {
        expect(statSync(dirname(connection.connectionFile)).mode & 0o777).toBe(0o700)
        expect(statSync(connection.connectionFile).mode & 0o777).toBe(0o600)
      }
      // The temporary reservation sockets have actually released their handles.
      const server = createServer()
      try { await new Promise<void>((resolve, reject) => { server.once('error', reject); server.listen(connection.config.shell_port, '127.0.0.1', resolve) }) }
      finally { await new Promise<void>(resolve => server.close(() => resolve())) }
    }
  } finally { connections.forEach(connection => connection.cleanup()) }
  for (const connection of connections) expect(existsSync(dirname(connection.connectionFile))).toBe(false)
})

it('cleans its own file idempotently and retains unexpected contents', async () => {
  const connection = await createLocalKernelConnection(), root = dirname(connection.connectionFile), marker = join(root, 'keep.txt')
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    writeFileSync(marker, 'keep unexpected file')
    connection.cleanup(); connection.cleanup()
    expect(existsSync(connection.connectionFile)).toBe(false)
    expect(readFileSync(marker, 'utf8')).toBe('keep unexpected file')
    expect(error).toHaveBeenCalled()
  } finally { rmSync(marker, { force: true }); rmdirSync(root); error.mockRestore() }
})

it('closes earlier reservations if a later listen fails', async () => {
  const original = Server.prototype.listen, servers: Server[] = []
  const listen = vi.spyOn(Server.prototype, 'listen').mockImplementation(function (this: Server, ...args: any[]) {
    servers.push(this)
    if (servers.length === 2) throw new Error('owned reservation failure')
    return (original as Function).apply(this, args)
  })
  try {
    await expect(createLocalKernelConnection()).rejects.toThrow('owned reservation failure')
    expect(servers).toHaveLength(2)
    expect(servers.every(server => !server.listening)).toBe(true)
  } finally { listen.mockRestore(); for (const server of servers) if (server.listening) server.close() }
})
