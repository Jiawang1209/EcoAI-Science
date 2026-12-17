import { findScriptText, isProjectScript, MAX_SCRIPT_MATCHES, scriptQueryPattern, type ScriptContentMatch,
  type ScriptContentResult } from '../protocol/script-content-search.js'
import type { CodeDocument } from './state/code-editor.js'
import { tf } from './i18n/index.js'

export type FindProjectScriptContent = (query: string, excludePaths: string[]) => Promise<ScriptContentResult>
export type EditorScriptHit = ScriptContentMatch & { documentId?: string }
export type EditorScriptResults = { matches: EditorScriptHit[]; incomplete: boolean }

const maxDraftBytes = 2_000_000
const maxTotalDraftBytes = 16_000_000
const slashPath = (path: string) => path.replace(/\\/g, '/')

export async function findEditorScriptContent(
  docs: readonly CodeDocument[], query: string, searchDisk?: FindProjectScriptContent,
): Promise<EditorScriptResults> {
  const result: EditorScriptResults = { matches: [], incomplete: false }
  const pattern = scriptQueryPattern(query)
  const openPaths = new Set(docs.flatMap(doc => doc.path ? [slashPath(doc.path)] : []))
  let chars = 0
  for (const [index, doc] of docs.entries()) {
    if (doc.path && !isProjectScript(doc.path)) continue
    chars += doc.text.length
    if (doc.text.length > maxDraftBytes || chars > maxTotalDraftBytes) {
      result.incomplete = true
      continue
    }
    const limit = MAX_SCRIPT_MATCHES - result.matches.length
    const path = doc.path ?? doc.draftPath ?? tf('未命名脚本 {0}', index + 1)
    const hits = findScriptText(doc.text, pattern, limit + 1)
    result.matches.push(...hits.slice(0, limit).map(hit => ({ ...hit, path, documentId: doc.id })))
    if (hits.length > limit || result.matches.length === MAX_SCRIPT_MATCHES) {
      result.incomplete = true
      return result
    }
  }
  if (!searchDisk) return result
  try {
    const disk = await searchDisk(query, [...openPaths].filter(path => path.length <= 4096).slice(0, 256))
    const prefix = slashPath(disk.workspace).replace(/\/+$/, '') + '/'
    result.matches = result.matches.map(hit => {
      const path = slashPath(hit.path)
      return path.startsWith(prefix) ? { ...hit, path: path.slice(prefix.length) } : hit
    })
    const relevant = disk.matches.filter(hit => !openPaths.has(prefix + hit.path))
    const limit = MAX_SCRIPT_MATCHES - result.matches.length
    result.matches.push(...relevant.slice(0, limit))
    result.incomplete ||= disk.incomplete || relevant.length > limit
  } catch (error) {
    if (!result.matches.length) throw error
    result.incomplete = true
  }
  return result
}

export function scriptHitStillMatches(text: string, hit: EditorScriptHit, query: string): boolean {
  const row = text.split(/\r\n|\n|\r/)[hit.line - 1]
  return row !== undefined && row.search(scriptQueryPattern(query)) === hit.column
}
