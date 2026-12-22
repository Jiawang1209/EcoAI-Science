import { execFileSync } from "node:child_process"
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

function buildFonts(python: string, dir: string) {
  // Some progress scenarios support an SVG fallback without Matplotlib.
  const script = "import importlib.util\nif importlib.util.find_spec('matplotlib'):\n    import matplotlib.font_manager"
  execFileSync(python, ["-B", "-c", script], {
    cwd: dir, env: { ...process.env, MPLCONFIGDIR: dir }, timeout: 90_000,
  })
}

// macOS may spend tens of seconds enumerating fonts. Keep that work outside
// the UI assertion clock. Each Electron test still gets its own writable copy.
export function plotFontCache(build = buildFonts) {
  const cache = new Map<string, [string, Buffer][]>()
  return (python: string) => {
    const existing = cache.get(python)
    if (existing) return existing
    const dir = mkdtempSync(join(tmpdir(), "ecoai-fonts-"))
    try {
      build(python, dir)
      const files = readdirSync(dir).filter(name => /^fontlist-v[\d.]+\.json$/.test(name))
        .map((name): [string, Buffer] => [name, readFileSync(join(dir, name))])
      cache.set(python, files)
      return files
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }
}
