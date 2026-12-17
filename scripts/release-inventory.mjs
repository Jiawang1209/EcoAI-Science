/** Release may be partial, but every missing platform/architecture asset must be named. */
import { appendFileSync, readdirSync } from "node:fs"
import { resolve } from "node:path"

const [directory, tag] = process.argv.slice(2)
try {
  if (!directory || !/^v\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/.test(tag ?? "")) throw new Error("需要附件目录和有效版本标签")
  const version = tag.slice(1), prefix = `EcoAI-Science-${version}-`
  const entries = readdirSync(directory, { withFileTypes: true })
  if (!entries.length) throw new Error("一个产物都没收到，全部打包作业失败了")
  const expected = ["mac-arm64.dmg", "mac-arm64.zip", "mac-x64.dmg", "mac-x64.zip", "win-x64.exe", "win-x64-portable.exe", "linux-x86_64.AppImage", "linux-amd64.deb", "linux-arm64.AppImage", "linux-arm64.deb"]
  const allowed = new Set(expected.map(suffix => prefix + suffix))
  for (const entry of entries) {
    if (!entry.isFile() || !allowed.has(entry.name)) throw new Error(`拒绝发布清单外的附件：${entry.name}`)
  }
  const names = new Set(entries.map(entry => entry.name))
  const missing = expected.filter(suffix => !names.has(prefix + suffix))
  const note = missing.length
    ? `> ⚠️ 这次发布缺少以下平台/架构附件：${missing.join("、")}。其余附件照常发布；请查看对应的打包作业。`
    : "macOS arm64/x64、Windows x64、Linux x64/arm64 的 10 份附件齐全。"
  console.log(note)
  if (missing.length) console.error(`::warning::缺少附件：${missing.join("、")}`)
  if (process.env.GITHUB_OUTPUT) {
    const files = entries.map(entry => resolve(directory, entry.name)).join("\n")
    appendFileSync(process.env.GITHUB_OUTPUT,
      `note<<ECOAI_INVENTORY\n${note}\nECOAI_INVENTORY\nfiles<<ECOAI_FILES\n${files}\nECOAI_FILES\n`)
  }
} catch (error) {
  console.error(`::error::${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
}
