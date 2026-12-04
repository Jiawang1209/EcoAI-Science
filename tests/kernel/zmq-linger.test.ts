import { expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

it('drops real old-key handshake frames after attach failure without changing live socket policy', () => {
  const result = spawnSync(process.execPath, ['--import', 'tsx', fileURLToPath(new URL('./run-zmq-residual.ts', import.meta.url))], {
    encoding: 'utf8', timeout: 15000,
  })
  expect(result.error, JSON.stringify({ status: result.status, signal: result.signal, stdout: result.stdout, stderr: result.stderr })).toBeUndefined()
  expect(result.signal).toBeNull(); expect(result.status).toBe(0)
  const evidence = JSON.parse(result.stdout.trim())
  expect(evidence.failure).toMatch(/握手没有回音/)
  expect(evidence.kills).toBe(1)
  expect(evidence.frames, 'closed sockets must not send the old HMAC key to a replacement endpoint').toEqual([])
  expect(evidence.oldLinger).toBe(-1)
  expect(evidence.existingLinger).toBe(-1)
  expect(evidence.newLinger).toBe(0)
})
