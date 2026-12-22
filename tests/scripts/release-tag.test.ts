import { execFileSync, spawnSync } from "node:child_process"
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { expect, it } from "vitest"

it.each(["bump", "stale lock", "wrong root"] as const)("release tag in an isolated EcoAI repository · %s", scenario => {
  const cwd = mkdtempSync(join(tmpdir(), "ecoai-tag-"))
  const env = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, HOME: cwd,
    GIT_CONFIG_GLOBAL: join(cwd, "empty.gitconfig"), GIT_CONFIG_NOSYSTEM: "1" }
  const git = (...args: string[]) => execFileSync("git", args, { cwd, env, encoding: "utf8" }).trim()
  try {
    mkdirSync(join(cwd, "scripts"))
    for (const file of ["scripts/release-tag.mjs", "scripts/verify-release.mjs", "electron-builder.yml"])
      copyFileSync(file, join(cwd, file))
    mkdirSync(join(cwd, "node_modules"))
    symlinkSync(resolve("node_modules/yaml"), join(cwd, "node_modules/yaml"), "junction")
    writeFileSync(join(cwd, ".gitignore"), "node_modules/\n")
    const version = "0.0.2"
    const manifest = { name: "ecoai-science", version: scenario === "stale lock" ? version : "0.0.1",
      homepage: "https://github.com/Jiawang1209/EcoAI-Science" }
    const root = { name: scenario === "wrong root" ? "other" : manifest.name, version: "0.0.1" }
    const lock = { name: manifest.name, version: root.version, lockfileVersion: 3,
      packages: { "": root, "node_modules/example": { version: "0.0.1" } } }
    for (const [file, data] of Object.entries({ "package.json": manifest, "package-lock.json": lock }))
      writeFileSync(join(cwd, file), JSON.stringify(data, null, 2) + "\n")
    git("init", "-q")
    git("config", "user.name", "Test")
    git("config", "user.email", "test@example.invalid")
    git("add", ".")
    git("commit", "-qm", "fixture")
    const result = spawnSync(process.execPath, ["scripts/release-tag.mjs", version], { cwd, env, encoding: "utf8" })
    if (scenario === "wrong root") {
      expect(result.status).toBe(1)
      expect(result.stderr).toContain("package-lock.json")
      expect(git("tag")).toBe("")
      expect(git("rev-list", "--count", "HEAD")).toBe("1")
    } else {
      expect(result.status, result.stderr).toBe(0)
      expect(JSON.parse(git("show", "v0.0.2:package.json"))).toEqual({ ...manifest, version })
      expect(JSON.parse(git("show", "v0.0.2:package-lock.json"))).toEqual({
        ...lock, version, packages: { ...lock.packages, "": { ...root, version } },
      })
    }
    expect(git("status", "--porcelain")).toBe("")
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
})
