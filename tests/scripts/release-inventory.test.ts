import { mkdtempSync, writeFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { spawnSync } from "node:child_process"
import { expect, it } from "vitest"
const suffixes = ["mac-arm64.dmg", "mac-arm64.zip", "mac-x64.dmg", "mac-x64.zip", "win-x64.exe", "win-x64-portable.exe", "linux-x86_64.AppImage", "linux-amd64.deb", "linux-arm64.AppImage", "linux-arm64.deb"]
function inventory(suffix: string[], extra?: string) {
  const dir = mkdtempSync(join(tmpdir(), "ecoai-inventory-"))
  try {
    for (const name of suffix) writeFileSync(join(dir, `EcoAI-Science-0.0.7-${name}`), "package")
    if (extra) writeFileSync(join(dir, extra), "bad")
    return spawnSync(process.execPath, [resolve("scripts/release-inventory.mjs"), dir, "v0.0.7"], { encoding: "utf8", env: { ...process.env, GITHUB_OUTPUT: "" } })
  } finally { rmSync(dir, { recursive: true, force: true }) }
}
it("完整的十份平台/架构附件才声明齐全", () => {
  const result = inventory(suffixes)
  expect(result.status, result.stderr).toBe(0)
  expect(result.stdout).toContain("10")
  expect(result.stdout).toContain("齐全")
})
it("少 Linux ARM64 时仍允许部分发布，同时逐架构说明缺少的两份包", () => {
  const result = inventory(suffixes.filter(name => !name.startsWith("linux-arm64")))
  expect(result.status, result.stderr).toBe(0)
  expect(result.stdout).toContain("linux-arm64.AppImage")
  expect(result.stdout).toContain("linux-arm64.deb")
  expect(result.stdout).not.toContain("齐全")
})
it("零附件和错误品牌/版本不能发布", () => {
  expect(inventory([]).status).toBe(1)
  expect(inventory(suffixes, "DAWN-Science-0.0.7-mac-arm64.dmg").status).toBe(1)
  expect(inventory(suffixes, "EcoAI-Science-0.0.6-mac-arm64.dmg").status).toBe(1)
})
