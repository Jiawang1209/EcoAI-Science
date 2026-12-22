import { z } from 'zod'
import { PROJECT_REWRITE_FILES, PROJECT_REWRITE_OUTPUT_LENGTH } from '../protocol/project-rewrite.js'
import { scriptDiffBlockStarts, scriptEditDiff, type ScriptDiffLine } from './code-editor-ai.js'
import type { CodeDocument, ProjectDraftChange } from './state/code-editor.js'
import { t } from './i18n/index.js'

export interface ProjectRevision extends ProjectDraftChange {
  label: string
  lines: ScriptDiffLine[]
  blocks: number[]
}

const proposal = z.array(z.object({
  id: z.number().int().min(0).max(PROJECT_REWRITE_FILES - 1),
  text: z.string().max(PROJECT_REWRITE_OUTPUT_LENGTH).refine(text => !!text.trim() && !text.includes('\0')),
}).strict()).max(PROJECT_REWRITE_FILES)

export function projectRevisions(raw: string, drafts: readonly CodeDocument[], labels: readonly string[]): ProjectRevision[] {
  const invalid = () => new Error(t('模型没有返回有效的文件编号和完整脚本'))
  if (raw.length > PROJECT_REWRITE_OUTPUT_LENGTH) throw invalid()
  const trimmed = raw.trim()
  const fenced = /^```(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n[ \t]*```$/i.exec(trimmed)
  let value: unknown
  try { value = JSON.parse(fenced?.[1] ?? trimmed) } catch { throw invalid() }
  const parsed = proposal.safeParse(value)
  if (!parsed.success || new Set(parsed.data.map(row => row.id)).size !== parsed.data.length ||
      parsed.data.some(row => !drafts[row.id])) throw invalid()
  return parsed.data.flatMap(row => {
    const draft = drafts[row.id]!
    const before = draft.text
    const after = row.text.replace(/\r\n?|\n/g, before.includes('\r\n') ? '\r\n' : '\n')
    if (after === before) return []
    const lines = scriptEditDiff(before, after)
    return [{ id: draft.id, before, after, label: labels[row.id]!, lines, blocks: scriptDiffBlockStarts(lines) }]
  })
}

export function applyProjectBlocks(file: Pick<ProjectRevision, "before" | "after" | "lines">, omitted: readonly number[]): string {
  if (!omitted.length) return file.after
  const excluded = new Set(omitted)
  const before = file.before.match(/[^\n]*\n|[^\n]+$/g) ?? []
  const after = file.after.match(/[^\n]*\n|[^\n]+$/g) ?? []
  let useOriginal = false
  return file.lines.map((line, index) => {
    if (line.kind === 'context') return before[line.oldLine! - 1]
    if (index === 0 || file.lines[index - 1]!.kind === 'context') useOriginal = excluded.has(index)
    return useOriginal
      ? (line.kind === 'del' ? before[line.oldLine! - 1] : '')
      : (line.kind === 'add' ? after[line.newLine! - 1] : '')
  }).join('')
}
