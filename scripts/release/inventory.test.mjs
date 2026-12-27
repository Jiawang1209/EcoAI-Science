import { test } from "node:test"
import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { tmpdir } from "node:os"
import { collectAssets, expectedAssets } from "./inventory.mjs"

const version = "1.1.20"
const files = expectedAssets(version)
const mac = files.filter(f => f.platform === "mac").map(f => f.name)

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "ecoai-collect-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const source = join(dir, "downloads")
  const dest = join(dir, "artifacts")
  const stage = (folder, file, data = "payload") => {
    mkdirSync(join(source, folder), { recursive: true })
    writeFileSync(join(source, folder, file), data)
  }
  return { source, dest, stage, collect: () => collectAssets(source, dest, version) }
}

test("download-artifact with zero or one matching archive", t => {
  assert.deepEqual(fixture(t).collect(), [])
  const f = fixture(t)
  for (const name of mac) f.stage("", name)

  assert.deepEqual(f.collect(), mac)
  const mixed = fixture(t)
  for (const asset of files) mixed.stage("", asset.name)
  assert.throws(mixed.collect, /Mixed platforms/)
})

test("combine earlier artifacts and retries, reject invalid paths, owners and empty files", t => {
  const f = fixture(t)
  for (const asset of files) {
    if (asset.platform !== "mac") f.stage("ecoai-installer-a1-r0-" + asset.platform, asset.name)
  }
  const good = "ecoai-installer-a1-r1-mac"
  f.stage(good, mac[0], "old")
  f.stage("ecoai-installer-a2-r0-mac", mac[0], "new")
  f.stage(good, mac[1], "")
  assert.equal(f.collect().length, 7)
  assert.equal(readFileSync(join(f.dest, mac[0]), "utf8"), "new")
})

test("EcoAI keeps the strict allowlist across rounds and rejects historical and misrouted packages", t => {
  for (const [folder, name] of [
    ["", "other.zip"], ["", mac[0].replace("EcoAI", "DAWN")],
    ["", mac[0].replace(version, "0.0.7")], ["ecoai-installer-a1-r1-win", mac[0]], ["unknown", mac[0]]
  ]) {
    const f = fixture(t)
    f.stage(folder, name)
    assert.throws(f.collect, /Unexpected/)
  }
  const f = fixture(t)
  f.stage("", mac[0])
  symlinkSync(mac[0], join(f.source, mac[1]))
  assert.throws(f.collect, /Unexpected/)
})
