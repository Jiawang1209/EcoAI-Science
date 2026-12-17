import { z } from 'zod'
import { stripAnsi } from './ansi.js'
import type { ScriptExecution } from './script-execution-history.js'
import type { CodeDocument } from './state/code-editor.js'

export const MAX_EXPERIMENTS = 15
export const MAX_EXPERIMENT_BYTES = 4 * 1024 * 1024
const DATABASE = 'ecoai-script-experiments'
const STORE = 'sessions'

export type ExperimentFields = {
  title: string
  parameters: string
  dataset: string
  split: string
  metric: string
  value: string
}
const recordSchema = z.object({
  id: z.string().uuid(),
  at: z.number().finite(),
  title: z.string().min(1).max(300),
  parameters: z.string().max(300),
  dataset: z.string().max(300),
  split: z.string().max(300),
  metric: z.string().max(300),
  value: z.string().max(300),
  path: z.string(),
  language: z.enum(['python', 'R']),
  text: z.string().min(1),
  run: z.object({
    id: z.string().min(1), at: z.number().finite(), code: z.string(), line: z.int().positive().optional(),
    summary: z.string().max(4001), status: z.enum(['ok', 'error', 'interrupted']),
  }).optional(),
})
export type ExperimentRecord = z.infer<typeof recordSchema>

export function metricValue(value: string): number | undefined {
  const text = value.trim()
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text)) return
  const number = Number(text)
  if (Number.isFinite(number)) return number
}

export function experimentDelta(latest: ExperimentFields, older: ExperimentFields): number | undefined {
  if (!latest.dataset || !latest.split || !latest.metric ||
    latest.dataset !== older.dataset || latest.split !== older.split || latest.metric !== older.metric) return
  const from = metricValue(older.value)
  const to = metricValue(latest.value)
  if (from === undefined || to === undefined) return
  const delta = to - from
  if (Number.isFinite(delta)) return Number(delta.toPrecision(10))
}

function summarize(execution: ScriptExecution): string {
  let summary = ''
  for (const { output } of execution.cell.outputs) {
    const chunk = output.kind === 'stream' ? output.text
      : output.kind === 'error' ? output.ename + ': ' + output.evalue
      : output.mediaType === 'text/plain' && !output.tooLarge ? output.data : '[' + output.mediaType + ']'
    const remaining = 4000 - summary.length
    const separator = summary && !summary.endsWith('\n') ? '\n' : ''
    const content = separator + chunk
    summary += stripAnsi(content.slice(0, remaining))
    if (content.length > remaining || summary.length >= 4000) return summary + '…'
  }
  return summary
}

export function createExperiment(doc: CodeDocument, fields: ExperimentFields, execution?: ScriptExecution): ExperimentRecord {
  const { run, cell } = execution ?? {}
  return recordSchema.parse({
    id: crypto.randomUUID(), at: Date.now(),
    title: fields.title.trim(), parameters: fields.parameters.trim(), dataset: fields.dataset.trim(),
    split: fields.split.trim(), metric: fields.metric.trim(), value: fields.value.trim(),
    path: doc.path ?? doc.draftPath ?? '', language: run?.language ?? doc.language, text: run?.snapshot ?? doc.text,
    ...(run && cell && execution && {
      run: {
        id: cell.id, at: run.at, code: run.code, line: run.selection?.line,
        summary: summarize(execution), status: cell.interrupted ? 'interrupted' : cell.status,
      },
    }),
  })
}

export class ExperimentCapacityError extends Error {}

function openExperiments(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
  })
}

type Write = { add: ExperimentRecord } | { remove: string }

/** Read and update a session within one transaction so windows cannot overwrite each other's additions. */
export async function experimentRecords(scope: string, write?: Write): Promise<ExperimentRecord[]> {
  const db = await openExperiments()
  try {
    return await new Promise((resolve, reject) => {
      const tx = write ? db.transaction(STORE, 'readwrite', { durability: 'strict' }) : db.transaction(STORE)
      const records = tx.objectStore(STORE)
      const read = records.get(scope)
      let rows: ExperimentRecord[] = []
      let problem: unknown
      tx.oncomplete = () => resolve(rows)
      tx.onabort = () => reject(problem ?? tx.error ?? new Error('Experiment storage transaction aborted'))
      read.onsuccess = () => {
        try {
          rows = z.array(recordSchema).max(MAX_EXPERIMENTS).parse(read.result ?? [])
          if (!write) return
          rows = 'add' in write ? [write.add, ...rows.filter(row => row.id !== write.add.id)] :
            rows.filter(row => row.id !== write.remove)
          if (rows.length > MAX_EXPERIMENTS || new Blob([JSON.stringify(rows)]).size > MAX_EXPERIMENT_BYTES) {
            throw new ExperimentCapacityError()
          }
          if (rows.length) records.put(rows, scope)
          else records.delete(scope)
        } catch (error) {
          problem = error
          tx.abort()
        }
      }
    })
  } finally {
    db.close()
  }
}
