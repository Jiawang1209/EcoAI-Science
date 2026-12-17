import { lstat, opendir, realpath } from 'node:fs/promises'
import { isAbsolute, join, relative, sep } from 'node:path'
import { DEFAULT_IGNORED } from './access.js'
import { CODE_DOCUMENT_MAX_BYTES, readLocalCodeDocument } from './code-document.js'
import { findScriptText, isProjectScript, MAX_SCRIPT_MATCHES, scriptQueryPattern,
  type ScriptContentResult } from '../protocol/script-content-search.js'

const skippedDirs = new Set([...DEFAULT_IGNORED, 'build', 'dist', 'venv', 'renv', 'vendor', 'target'])
const maxBytes = 16 * CODE_DOCUMENT_MAX_BYTES
const maxVisited = 5000

export async function searchLocalScriptContent(workspace: string, query: string, excludePaths: readonly string[] = []): Promise<ScriptContentResult> {
  const root = await realpath(workspace)
  const displayRoot = root.split(sep).join('/')
  const result: ScriptContentResult = { workspace: displayRoot, matches: [], incomplete: false }
  const excluded = new Set(excludePaths)
  const pattern = scriptQueryPattern(query)
  const deadline = performance.now() + 2_500
  const directories = [root]
  let visited = 0
  let bytes = 0
  const stop = () => {
    const limited = visited >= maxVisited || result.matches.length >= MAX_SCRIPT_MATCHES || performance.now() >= deadline
    if (limited) result.incomplete = true
    return limited
  }
  for (let index = 0; index < directories.length; index++) {
    if (stop()) break
    const dir = directories[index]!
    try {
      // Reject directories exchanged for links since enumeration.
      if (await realpath(dir) !== dir) { result.incomplete = true; continue }
      for await (const entry of await opendir(dir)) {
        if (stop()) return result
        visited++
        if (entry.name.startsWith('.') || entry.isSymbolicLink()) continue
        const file = join(dir, entry.name)
        if (entry.isDirectory()) {
          if (!skippedDirs.has(entry.name)) directories.push(file)
          continue
        }
        if (!entry.isFile() || !isProjectScript(entry.name)) continue
        if (excluded.has(file.split(sep).join('/'))) continue
        const rel = relative(root, file)
        const path = rel.split(sep).join('/')
        if (isAbsolute(rel) || rel === '..' || rel.startsWith('..' + sep) || path.length > 4096) continue
        try {
          const stat = await lstat(file)
          if (!stat.isFile() || stat.size > CODE_DOCUMENT_MAX_BYTES || await realpath(file) !== file) {
            result.incomplete = true
            continue
          }
          if (bytes + stat.size > maxBytes) { result.incomplete = true; return result }
          bytes += stat.size
          const loaded = await readLocalCodeDocument(root, file)
          if (loaded.path !== file.split(sep).join('/')) { result.incomplete = true; continue }
          bytes += Math.max(0, Buffer.byteLength(loaded.text) - stat.size)
          if (bytes > maxBytes) { result.incomplete = true; return result }
          const left = MAX_SCRIPT_MATCHES - result.matches.length
          const matches = findScriptText(loaded.text, pattern, left + 1)
          result.matches.push(...matches.slice(0, left).map(match => ({ ...match, path })))
          if (matches.length > left) { result.incomplete = true; return result }
        } catch {
          result.incomplete = true
        }
      }
    } catch {
      result.incomplete = true
    }
  }
  return result
}
