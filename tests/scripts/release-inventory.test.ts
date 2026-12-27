import { cpSync, readdirSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve, sep } from "node:path"
import { spawnSync } from "node:child_process"
import { expect, it } from "vitest"
import { parse } from "yaml"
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

it("拒绝同品牌同版本但不属于发布矩阵的附件", () => {
  expect(inventory(suffixes, "EcoAI-Science-0.0.7-preview.zip").status).toBe(1)
})

type ReleaseStep = {
  uses?: string
  id?: string
  run?: string
  env?: Record<string, string>
  with?: Record<string, string | boolean>
}

it.each([suffixes.length, 8])("仓库已有截图和旧包时，只发布本次下载并核对的 %i 份安装包", count => {
  const workflow = parse(readFileSync(".github/workflows/release-publish.yml", "utf8"))
  const steps: ReleaseStep[] = workflow.jobs.reconcile.steps
  const download = steps.find(step => step.uses?.startsWith("actions/download-artifact@"))!
  const check = steps.find(step => step.run === "node scripts/release/inventory.mjs")!
  const publish = steps.find(step => step.id === "assets")!
  const root = mkdtempSync(join(tmpdir(), "ecoai release "))
  try {
    const checkout = join(root, "checkout")
    const temp = join(root, "runner temp")
    mkdirSync(join(checkout, "artifacts/case-card-border"), { recursive: true })
    writeFileSync(join(checkout, "package.json"), JSON.stringify({version: "1.0.1"}))
    if (count < suffixes.length) writeFileSync(join(checkout, "artifacts/EcoAI-Science-1.0.0-win-x64.exe"), "old")
    cpSync("scripts/release", join(checkout, "scripts/release"), {recursive:true})

    const path = String(download.with!.path).replace("${{ runner.temp }}", temp)
    const dir = resolve(checkout, path)
    expect(dir.startsWith(root + sep)).toBe(true)
    mkdirSync(dir, { recursive: true })
    const files = suffixes.slice(0, count).map(suffix => `EcoAI-Science-1.0.1-${suffix}`)
    for (const [i, file] of files.entries()) {
      const folder = join(dir, 'ecoai-installer-a1-r0-' + (i < 4 ? 'mac' : i < 6 ? 'win' : i < 8 ? 'linux-x64' : 'linux-arm64'))
      mkdirSync(folder, { recursive: true })
      writeFileSync(join(folder, file), "new")
    }
    const result = spawnSync("bash", ["-eo", "pipefail", "-c", check.run!], {
      cwd: checkout, encoding: "utf8",
      env: { ...process.env, RUNNER_TEMP: temp, GITHUB_REF_NAME: "v1.0.1" },
    })
    expect(result.status, result.stderr).toBe(0)
    expect(dir.startsWith(temp + sep)).toBe(true)
    expect(download.with).toMatchObject({ pattern: "ecoai-installer-a*-r*-*", "merge-multiple": false })
    expect(publish.run).toBe("node scripts/release/publish.mjs")
    const staged = join(temp, 'ecoai-assets')
    expect(readdirSync(staged).sort()).toEqual(files.sort())
    for (const name of files) expect(readFileSync(join(staged,name), 'utf8')).toBe('new')
  } finally { rmSync(root, { recursive: true, force: true }) }
})
