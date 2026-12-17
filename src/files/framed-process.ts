import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'

type Packet = Record<string, unknown>
const maximumPacket = 4 * 1024 * 1024
const boundary = Buffer.from('\r\n\r\n')

export class FramedProcessExit extends Error {
  constructor(readonly code: number | null, stderr: string) {
    super(stderr || 'Protocol process exited')
  }
}

export function startFramedProcess(
  executable: string,
  args: readonly string[],
  receive: (packet: Packet) => void,
  ended: (error: Error) => void,
) {
  const processGroup = process.platform !== 'win32'
  const child = spawn(executable, args, { cwd: tmpdir(), windowsHide: true, detached: processGroup })
  let buffered = Buffer.alloc(0)
  let stopped = false
  let stderr = ''
  child.stderr.setEncoding('utf8').on('data', (chunk: string) => { stderr = (stderr + chunk).slice(-2000) })
  const close = (error = new Error('Protocol process closed')) => {
    if (stopped) return
    stopped = true
    child.stdin.destroy()
    child.stdout.destroy()
    if (child.pid) {
      if (processGroup) {
        try { process.kill(-child.pid, 'SIGKILL') } catch { /* The process group has already exited. */ }
      } else child.kill()
    }
    ended(error)
  }
  child.once('error', close)
  child.stdin.on('error', close)
  child.once('close', code => close(new FramedProcessExit(code, stderr.trim())))
  child.stdout.on('data', (data: Buffer) => {
    if (stopped) return
    try {
      buffered = Buffer.concat([buffered, data])
      while (buffered.length) {
        const headerEnd = buffered.indexOf(boundary)
        if (headerEnd < 0) {
          if (buffered.length > 4096) throw new Error('Invalid protocol header')
          return
        }
        if (headerEnd > 4096) throw new Error('Invalid protocol header')
        const lengths = [...buffered.toString('ascii', 0, headerEnd).matchAll(/^Content-Length:\s*(\d+)\s*$/gim)]
        const length = Number(lengths[0]?.[1])
        if (lengths.length !== 1 || !Number.isSafeInteger(length) || length < 1 || length > maximumPacket) throw new Error('Invalid protocol frame length')
        const start = headerEnd + boundary.length
        if (buffered.length < start + length) return
        const packet: unknown = JSON.parse(buffered.toString('utf8', start, start + length))
        buffered = buffered.subarray(start + length)
        if (!packet || typeof packet !== 'object' || Array.isArray(packet)) throw new Error('Invalid protocol frame')
        receive(packet as Packet)
        if (stopped) return
      }
    } catch (error) {
      close(error instanceof Error ? error : new Error(String(error)))
    }
  })
  return {
    close,
    send(packet: Packet) {
      if (stopped) throw new Error('Protocol process closed')
      const body = JSON.stringify(packet)
      child.stdin.write('Content-Length: ' + Buffer.byteLength(body) + '\r\n\r\n' + body)
    },
  }
}
