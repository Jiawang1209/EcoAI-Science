import { existsSync, linkSync, lstatSync, mkdirSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { pathToFileURL } from "node:url"

const files = [
  ["mac", "mac-arm64.dmg", "macOS arm64 dmg"],
  ["mac", "mac-arm64.zip", "macOS arm64 zip"],
  ["mac", "mac-x64.dmg", "macOS x64 dmg"],
  ["mac", "mac-x64.zip", "macOS x64 zip"],
  ["win", "win-x64.exe", "Windows installer x64"],
  ["win", "win-x64-portable.exe", "Windows portable x64"],
  ["linux-x64", "linux-x86_64.AppImage", "Linux x64 AppImage"],
  ["linux-x64", "linux-amd64.deb", "Linux x64 deb"],
  ["linux-arm64", "linux-arm64.AppImage", "Linux arm64 AppImage"],
  ["linux-arm64", "linux-arm64.deb", "Linux arm64 deb"],
]
export const platforms = [...new Set(files.map(([platform]) => platform))]

export function expectedAssets(version) {
  if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(version)) throw new Error("Invalid release version")
  return files.map(([platform, suffix, label]) => ({
    name: `EcoAI-Science-${version}-${suffix}`, label, platform,
  }))
}

export function inventoryNote(missing) {
  if (!missing.length) return "10 份安装包与便携归档齐全。"
  return `> ⚠️ 这次发布**缺**这些平台的包： ${missing.map(asset => asset.label + " (" + asset.name + ")").join("、")}。请查看 Actions 中的打包记录。`
}

// Keep the runner's downloads separate from the checkout's executable scripts.
// A manual re-run may supply several copies of a file. Prefer the latest valid one.
export function collectAssets(source, destination, version) {
  const expected = expectedAssets(version)
  mkdirSync(destination)
  if (!existsSync(source)) return []
  const entries = readdirSync(source, { withFileTypes: true })
  const folders = entries
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort((a, b) => b.localeCompare(a, "en", { numeric: true }))
  if (folders.length && folders.length !== entries.length) throw new Error("Unexpected mixed installer layout")
  // download-artifact v8 flattens a single match even with merge-multiple: false.
  if (!folders.length) {
    const names = new Set(entries.filter(entry => entry.isFile()).map(entry => entry.name))
    const owners = new Set(expected.filter(asset => names.has(asset.name)).map(asset => asset.platform))
    if (owners.size > 1) throw new Error("Mixed platforms in one installer artifact")
    folders.push("")
  }
  const allowed = new Map(expected.map(asset => [asset.name, asset.platform]))
  const collected = new Set()
  for (const folder of folders) {
    const match = /^ecoai-installer-a\d+-r[0-3]-(.+)$/.exec(folder)
    if (folder && !match) throw new Error("Unexpected installer directory")
    for (const item of readdirSync(join(source, folder), { withFileTypes: true })) {
      const owner = allowed.get(item.name)
      if (!owner || !item.isFile() || (match && owner !== match[1])) {
        throw new Error("Unexpected installer file or platform")
      }
    }
    for (const { name, platform } of expected) {
      if ((match && platform !== match[1]) || collected.has(name)) continue
      const file = join(source, folder, name)
      const stat = lstatSync(file, { throwIfNoEntry: false })
      if (!stat?.isFile() || !stat.size) continue
      linkSync(file, join(destination, name))
      collected.add(name)
    }
  }
  return [...collected]
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { version } = JSON.parse(readFileSync("package.json", "utf8"))
  if (process.env.GITHUB_REF_NAME !== `v${version}`) throw new Error("Tag and package version differ")
  const root = process.env.RUNNER_TEMP
  if (!root) throw new Error("Missing runner temporary directory")
  const files = collectAssets(join(root, "ecoai-downloads"), join(root, "ecoai-assets"), version)
  console.log(`Validated ${files.length} local release files for v${version}`)
}
