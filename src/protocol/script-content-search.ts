import { z } from 'zod'

export const MAX_SCRIPT_MATCHES = 100
export const MAX_SCRIPT_QUERY = 160
export const scriptContentRequest = z.object({
  sessionId: z.string().min(1).optional(),
  projectId: z.string().min(1).optional(),
  query: z.string().trim().min(1).max(MAX_SCRIPT_QUERY),
  excludePaths: z.array(z.string().min(1).max(4096)).max(256).optional(),
}).strict().refine(({ sessionId, projectId }) => Boolean(sessionId) !== Boolean(projectId))

const scriptPosition = z.object({
  line: z.int().positive(),
  column: z.int().nonnegative(),
  snippet: z.string().max(180),
})
export const scriptContentMatch = scriptPosition.extend({ path: z.string().min(1).max(4096) }).strict()
export const scriptContentResult = z.object({
  workspace: z.string().min(1),
  matches: z.array(scriptContentMatch).max(MAX_SCRIPT_MATCHES),
  incomplete: z.boolean(),
}).strict()

export type ScriptContentMatch = z.infer<typeof scriptContentMatch>
export type ScriptContentResult = z.infer<typeof scriptContentResult>

export function isProjectScript(path: string): boolean {
  return /\.(?:py[iw]?|r|rmd|qmd|js|ts|jl|sql|sh)$/i.test(path)
}

export const scriptQueryPattern = (query: string) => new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'iu')

/** Literal matches retain one-based lines and zero-based UTF-16 editor columns. */
export function findScriptText(text: string, pattern: RegExp, limit: number): Array<z.infer<typeof scriptPosition>> {
  if (limit <= 0) return []
  const matches: Array<z.infer<typeof scriptPosition>> = []
  let line = 1
  let start = 0
  for (const end of text.matchAll(/\r\n|\n|\r|$/g)) {
    const row = text.slice(start, end.index)
    const column = row.search(pattern)
    if (column >= 0) {
      const from = Math.max(0, column - 34)
      const to = Math.min(row.length, from + 174)
      matches.push({ line, column, snippet: (from ? '…' : '') + row.slice(from, to) + (to < row.length ? '…' : '') })
      if (matches.length === limit) break
    }
    start = end.index + end[0].length
    line++
  }
  return matches
}

export const scriptContentOperations = {
  searchScriptContent: { request: scriptContentRequest, response: scriptContentResult, mutating: false },
} as const
