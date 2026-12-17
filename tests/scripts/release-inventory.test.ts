import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs"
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
  const workflow = parse(readFileSync(".github/workflows/release.yml", "utf8"))
  const steps: ReleaseStep[] = workflow.jobs.release.steps
  const download = steps.find(step => step.uses?.startsWith("actions/download-artifact@"))!
  const check = steps.find(step => step.id === "inventory")!
  const publish = steps.find(step => step.uses?.startsWith("softprops/action-gh-release@"))!
  const root = mkdtempSync(join(tmpdir(), "ecoai release "))
  try {
    const checkout = join(root, "checkout")
    const temp = join(root, "runner temp")
    const output = join(root, "outputs")
    mkdirSync(join(checkout, "artifacts/case-card-border"), { recursive: true })
    if (count < suffixes.length) writeFileSync(join(checkout, "artifacts/EcoAI-Science-1.0.0-win-x64.exe"), "old")
    mkdirSync(join(checkout, "scripts"))
    copyFileSync("scripts/release-inventory.mjs", join(checkout, "scripts/release-inventory.mjs"))

    const path = String(download.with!.path).replace("${{ runner.temp }}", temp)
    const dir = resolve(checkout, path)
    expect(dir.startsWith(root + sep)).toBe(true)
    mkdirSync(dir, { recursive: true })
    const files = suffixes.slice(0, count).map(suffix => join(dir, `EcoAI-Science-1.0.1-${suffix}`))
    for (const file of files) writeFileSync(file, "new")
    const result = spawnSync("bash", ["-eo", "pipefail", "-c", check.run!], {
      cwd: checkout, encoding: "utf8",
      env: { ...process.env, RELEASE_DIR: dir, GITHUB_REF_NAME: "v1.0.1", GITHUB_OUTPUT: output },
    })
    expect(result.status, result.stderr).toBe(0)
    expect(dir.startsWith(temp + sep)).toBe(true)
    expect(download.with).toMatchObject({ pattern: "ecoai-science-*", "merge-multiple": true })
    expect(check.env?.RELEASE_DIR).toBe("${{ steps.download.outputs.download-path }}")
    expect(download.id).toBe("download")
    expect(publish.with).toMatchObject({
      files: "${{ steps.inventory.outputs.files }}", body: "${{ steps.inventory.outputs.note }}",
      fail_on_unmatched_files: true,
    })
    const outputs = readFileSync(output, "utf8")
    expect(outputs.match(/^files<<([^\n]+)\n([\s\S]*?)\n\1$/m)?.[2]?.split("\n").sort()).toEqual(files.sort())
    expect(outputs).toContain(count === suffixes.length ? "10 份附件齐全" : "linux-arm64.deb")
  } finally { rmSync(root, { recursive: true, force: true }) }
})
