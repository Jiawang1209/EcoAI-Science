import { afterEach, expect, it, vi } from "vitest"
import { mkdtempSync, mkdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

const race = vi.hoisted(() => ({ afterOpen: undefined as (() => void) | undefined, noClone: false }))
vi.mock("node:fs", async importOriginal => {
  const fs = await importOriginal<typeof import("node:fs")>()
  const coarse = <T extends object | undefined>(s: T): T => s ? Object.assign(s, { ctimeMs: 0 }) : s
  return { ...fs, copyFileSync: (...args: Parameters<typeof fs.copyFileSync>) => {
    if (race.noClone && ((args[2] ?? 0) & fs.constants.COPYFILE_FICLONE_FORCE)) throw Object.assign(new Error("no reflink"), { code: "ENOTSUP" })
    return fs.copyFileSync(...args)
  }, lstatSync: (...args: Parameters<typeof fs.lstatSync>) => coarse(fs.lstatSync(...args)),
    fstatSync: (...args: Parameters<typeof fs.fstatSync>) => coarse(fs.fstatSync(...args)) }
})
vi.mock("node:fs/promises", async importOriginal => {
  const fs = await importOriginal<typeof import("node:fs/promises")>()
  return { ...fs, lstat: async (...args: Parameters<typeof fs.lstat>) => Object.assign(await fs.lstat(...args), { ctimeMs: 0 }),
    open: async (...args: Parameters<typeof fs.open>) => {
      const handle = await fs.open(...args)
      const stat = handle.stat.bind(handle)
      handle.stat = (async (...a: Parameters<typeof stat>) => Object.assign(await stat(...a), { ctimeMs: 0 })) as typeof handle.stat
      const change = race.afterOpen
      race.afterOpen = undefined
      change?.()
      return handle
    } }
})
import { 检查点存档 } from "../../src/project/checkpoints.js"

const dirs: string[] = []
afterEach(() => { race.afterOpen = undefined; race.noClone = false; for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true }) })

it("ctime 完全相同也不能把首次 await 后的用户内容认作收尾起点", async () => {
  const dir = mkdtempSync(join(tmpdir(), "ecoai-coarse-checkpoint-")); dirs.push(dir)
  const ws = join(dir, "ws"), archive = join(dir, "archive"); mkdirSync(ws)
  writeFileSync(join(ws, "a.bin"), Buffer.alloc(1024 * 1024))
  const write = (text: string) => { writeFileSync(join(ws, "z.txt"), text); utimesSync(join(ws, "z.txt"), 1700000000, 1700000000) }
  write("BASE")
  const store = new 检查点存档(ws, archive)
  await store.开轮("e1")
  write("AGNT")
  race.afterOpen = () => write("USER")
  await store.收尾()
  const result = await new 检查点存档(ws, archive).回退({ 之后的用户: ["e1"], 在存档之前: false })
  expect(readFileSync(join(ws, "z.txt"), "utf8")).toBe("USER")
  expect(result.keep).toContainEqual({ path: "z.txt", reason: "changed_after" })
})

it("大文件的磁盘不支持强制快照时明确告知并保留，不用普通复制兜底认领", async () => {
  race.noClone = true
  const dir = mkdtempSync(join(tmpdir(), "ecoai-no-clone-")); dirs.push(dir)
  const ws = join(dir, "ws"), archive = join(dir, "archive"); mkdirSync(ws)
  const path = join(ws, "large.bin"), messages: string[] = []
  writeFileSync(path, Buffer.alloc(128 * 1024, 1))
  const store = new 检查点存档(ws, archive, { 喊: message => messages.push(message) })
  await store.开轮("e1")
  writeFileSync(path, Buffer.alloc(128 * 1024, 2))
  await store.收尾()
  const result = await store.回退({ 之后的用户: ["e1"], 在存档之前: false })
  expect(readFileSync(path)).toEqual(Buffer.alloc(128 * 1024, 2))
  expect(result.restored).toEqual([])
  expect(messages).toHaveLength(1)
  expect(messages[0]).toContain("不支持写时复制")
})
