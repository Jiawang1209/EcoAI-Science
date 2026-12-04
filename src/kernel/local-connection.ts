import { randomBytes } from 'node:crypto'
import { mkdtempSync, rmSync, rmdirSync, writeFileSync } from 'node:fs'
import { createServer, type AddressInfo, type Server } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { KernelConnectionInfo } from './types.js'

/** Reserve a complete OS-selected set together instead of every host probing from 9000. */
export async function createLocalKernelConnection() {
  const reservations: Server[] = []
  let root: string | undefined, connectionFile: string | undefined
  const cleanup = () => {
    if (!root || !connectionFile) return
    try { rmSync(connectionFile, { force: true }); rmdirSync(root) }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') console.error('[内核] 清理私有连接目录失败：', (error as Error).message) }
  }
  const release = async () => { await Promise.all(reservations.map(server => new Promise<void>(resolve => server.close(() => resolve())))) }
  try {
    const ports: number[] = []
    for (let i = 0; i < 5; i++) {
      const server = createServer(socket => socket.destroy()); reservations.push(server)
      await new Promise<void>((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve) })
      ports.push((server.address() as AddressInfo).port)
    }
    const config: KernelConnectionInfo & { version: number; transport: 'tcp'; signature_scheme: 'hmac-sha256' } = {
      version: 5, transport: 'tcp', signature_scheme: 'hmac-sha256', ip: '127.0.0.1', key: randomBytes(32).toString('hex'),
      hb_port: ports[0]!, control_port: ports[1]!, shell_port: ports[2]!, stdin_port: ports[3]!, iopub_port: ports[4]!,
    }
    root = mkdtempSync(join(tmpdir(), 'ecoai-kernel-connection-'))
    connectionFile = join(root, 'connection.json')
    writeFileSync(connectionFile, JSON.stringify(config), { mode: 0o600 })
    await release()
    return { config, connectionFile, cleanup }
  } catch (error) { await release(); cleanup(); throw error }
}
