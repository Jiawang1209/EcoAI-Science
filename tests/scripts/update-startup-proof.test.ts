import {expect,it} from 'vitest'
// @ts-expect-error public JavaScript startup verifier
import {verifyUpdateStartup} from '../../scripts/rehearsal-update-proof.mjs'
const ipc='2026-12-06T01:00:00.100Z 第一次 IPC 到达（listCredentials）'
const warm='2026-12-06T01:00:05.000Z 钥匙串预热 · 加密可用 · 1 ms'
const broken='2026-12-06T01:00:05.010Z 凭证：endpoint "deepseek" 的凭证无法解密，需要重新填写'
it('requires actual renderer IPC before successful warmup and target decryption failure',()=>{
 expect(verifyUpdateStartup([ipc,warm,broken].join('\n'))).toEqual({firstIpcLine:1,warmupLine:2,decryptionLine:3,providerId:'deepseek'})
})
it('allows a later unrelated failed credential without using it instead of the target failure',()=>{
 expect(verifyUpdateStartup([ipc,warm,broken,'凭证：endpoint "ssh:old" 的凭证无法解密，需要重新填写'].join('\n')).decryptionLine).toBe(3)
})
it.each([
 ['missing-warm',[ipc,broken]],
 ['missing-target',[ipc,warm,'凭证：endpoint "ssh:old" 的凭证无法解密，需要重新填写']],
 ['missing-ipc',[warm,broken]],
 ['warm-failed',[ipc,'钥匙串预热失败 · owned control',broken]],
 ['early-target',[ipc,broken,warm]],
 ['late-ipc',[warm,ipc,broken]],
 ['early-other-credential',[ipc,'凭证：endpoint "ssh:old" 的凭证无法解密，需要重新填写',warm,broken]],
 ['earlier-target-plus-later',[ipc,broken,warm,broken]],
])('rejects absent or reversed real startup evidence: %s',(_name,lines)=>{
 expect(()=>verifyUpdateStartup((lines as string[]).join('\n'))).toThrow()
})
