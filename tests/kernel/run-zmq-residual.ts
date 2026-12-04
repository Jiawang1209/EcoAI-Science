/** Real enchannel/ZMQ wires, absent peer, then a replacement peer with another key. */
import { Router, Dealer, context } from 'zeromq'
import { createHmac } from 'node:crypto'
import { attachKernelChannel } from '../../src/kernel/channel.js'
import type { KernelConnectionInfo } from '../../src/kernel/types.js'

const reserved: Router[] = []
const existing = new Dealer()
const oldLinger = existing.linger
let late: Router | undefined, probe: Dealer | undefined
try {
  const ports: number[] = []
  for (let i = 0; i < 5; i++) {
    const socket = new Router(); reserved.push(socket)
    await socket.bind('tcp://127.0.0.1:*')
    ports.push(Number(socket.lastEndpoint!.split(':').at(-1)))
  }
  for (const socket of reserved) socket.close()
  const info: KernelConnectionInfo = { transport: 'tcp', ip: '127.0.0.1',
    shell_port: ports[0]!, control_port: ports[1]!, stdin_port: ports[2]!, iopub_port: ports[3]!, hb_port: ports[4]!,
    signature_scheme: 'hmac-sha256', key: 'owned-old-key',
  }
  let failure = '', kills = 0
  try {
    await attachKernelChannel({ 连接信息: info, label: 'owned linger fixture', language: undefined,
      process: { kill: () => { kills++ }, exitCode: 0 }, handshakeTimeoutMs: 180,
    })
  } catch (error) { failure = String(error) }
  probe = new Dealer()
  late = new Router({ receiveTimeout: 700 })
  await late.bind(`tcp://127.0.0.1:${info.shell_port}`)
  const frames: { type: string; validOldSignature: boolean; validFreshSignature: boolean }[] = []
  while (true) {
    let message: Buffer[]
    try { message = await late.receive() } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'EAGAIN') break
      throw error
    }
    const boundary = message.findIndex(frame => frame.toString() === '<IDS|MSG>')
    if (boundary < 0) throw new Error('Expected Jupyter wire framing')
    const signature = message[boundary + 1]!.toString()
    const digest = (key: string) => {
      const hmac = createHmac('sha256', key)
      for (const frame of message.slice(boundary + 2, boundary + 6)) hmac.update(frame)
      return hmac.digest('hex')
    }
    frames.push({ type: JSON.parse(message[boundary + 2]!.toString()).msg_type,
      validOldSignature: signature === digest('owned-old-key'), validFreshSignature: signature === digest('owned-fresh-key'),
    })
  }
  console.log(JSON.stringify({ failure, kills, frames, oldLinger, existingLinger: existing.linger, newLinger: probe.linger }))
} finally {
  for (const socket of reserved) if (!socket.closed) socket.close()
  late?.close(); probe?.close(); existing.close()
  context.blocky = false
}
