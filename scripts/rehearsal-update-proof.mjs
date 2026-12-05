/** Require real production log events; absence never stands in for deferred decryption. */
export function verifyUpdateStartup(log, { providerId = 'deepseek' } = {}) {
  const lines = log.split(/\r?\n/)
  const ipc = lines.findIndex(line => line.includes('第一次 IPC 到达'))
  const warm = lines.findIndex(line => line.includes('钥匙串预热 · 加密可用'))
  const failed = lines.flatMap((line, index) => line.includes('凭证：') && line.includes('无法解密') ? [index] : [])
  const target = failed.find(index => lines[index].includes(`endpoint "${providerId}"`))
  if (ipc < 0 || warm < 0 || target === undefined) throw new Error('Missing renderer IPC, successful warmup or target decryption failure')
  if (ipc >= warm || failed.some(index => index <= warm)) throw new Error('Credential decryption was not deferred until after renderer IPC and warmup')
  return { firstIpcLine: ipc + 1, warmupLine: warm + 1, decryptionLine: target + 1, providerId }
}
