import { expect, it, vi } from "vitest"
import { existsSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { plotFontCache } from "../../e2e/plot-fonts.js"

it("prepares each interpreter once and keeps only font lists outside the temporary directory", () => {
  const build = vi.fn((python: string, dir: string) => {
    writeFileSync(join(dir, "fontlist-v3.11.0.json"), python)
    writeFileSync(join(dir, "matplotlibrc"), "not a font list")
  })
  const prepare = plotFontCache(build)
  const files = prepare("python-a")
  expect(files.map(([name]) => name)).toEqual(["fontlist-v3.11.0.json"])
  expect(prepare("python-a")[0]?.[1].toString()).toBe("python-a")
  expect(prepare("python-b")[0]?.[1].toString()).toBe("python-b")
  expect(build).toHaveBeenCalledTimes(2)
  for (const [, dir] of build.mock.calls) expect(existsSync(dir)).toBe(false)
})

it("surfaces preparation failure and cleans up even if the interpreter fails", () => {
  const build = vi.fn((_python: string, _dir: string) => { throw new Error("failed to scan") })
  expect(() => plotFontCache(build)("python")).toThrow("failed to scan")
  expect(existsSync(build.mock.calls[0]![1])).toBe(false)
})
