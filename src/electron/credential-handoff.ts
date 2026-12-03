import type { CredentialStore } from "./credentials.js"
import type { 交接箱 } from "../update/交接.js"

/** 在原钥匙串预热后收取交接，可在隔离目录独立验证。 */
export function 收凭证交接(凭证库: CredentialStore, 交接: 交接箱, 记: (message: string) => void): void {
  const 条目 = 交接.读()
  if (!条目) {
    交接.清()
    return
  }
  try {
    if (凭证库.broken().length === 0 && 凭证库.verified()) {
      记("更新交接：自己解得开，交接文件用不上，删了")
    } else {
      凭证库.导入明文(条目)
      记(`更新交接：${Object.keys(条目).length} 条凭证已用这一版的钥匙重新加密`)
    }
  } catch (e) {
    // **不许静默**：人会以为 key 还在，到发第一句话时才发现不在
    记(`更新交接失败，需要重新填写 key：${e instanceof Error ? e.message : String(e)}`)
  } finally {
    // 成功与失败两条路都删
    交接.清()
  }
}
