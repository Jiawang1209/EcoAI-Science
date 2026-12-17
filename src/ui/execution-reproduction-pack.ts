import { readComparisonTable } from '../delivery/comparison-table.js'
import { numericText } from '../delivery/numbers.js'
import { 认分隔符 } from '../files/table.js'
import type { ResponseOf } from '../protocol/index.js'
import type { Cell } from '../protocol/notebook-cells.js'
import { isKernelPlotOutput, kernelPlotFilename } from './kernel-plot-model.js'
import { t } from './i18n/index.js'
import { archiveLink, checkedArchivePaths, createResearchArchive, type ResearchArchive } from './research-archive-writer.js'

export type ExecutionCell = Cell & { language: 'python' | 'R' }
export type ExecutionEnvironment = Extract<ResponseOf<'getEnvironment'>, { kind: 'kernel' }>
export type LoadExecutionEnvironment = (language: ExecutionCell['language'], instanceId: string) => Promise<ExecutionEnvironment | undefined>

export function canPackExecution(cell: Cell): cell is ExecutionCell {
  return Boolean(cell.languageKnown && cell.language && !cell.orphan && !cell.interrupted &&
    cell.status !== 'running' && cell.code.trim() && !cell.code.startsWith('# inspect_data') &&
    cell.outputs.length && cell.outputs.every(output => output.kernelInstanceId === cell.outputs[0]?.kernelInstanceId))
}

/** Keep speculative or formula-like tabular evidence inside the inert JSON record. */
export function archiveTableExtension(text: string, expected?: ',' | '\t'): 'csv' | 'tsv' | undefined {
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)) return undefined
  const delimiter = expected ?? 认分隔符(text)
  if (delimiter === ';') return undefined
  try {
    const { columns, rows } = readComparisonTable(text, 20_000, delimiter)
    if (columns.length < 2 || !rows.length || rows.some(row => row.length !== columns.length)) return undefined
    if ([columns, ...rows].some(row => row.some(field => field.split(/[;\t]/).some(segment => {
      const value = segment.normalize('NFKC').trim()
      return /^[=+@-]/.test(value) && !numericText.test(value)
    })))) return undefined
    return delimiter === '\t' ? 'tsv' : 'csv'
  } catch {
    return undefined
  }
}

export function recordExecution(archive: ResearchArchive, cell: Cell, directory = '') {
  const plots: string[] = []
  const tables: string[] = []
  const table = (text: string, extension: 'csv' | 'tsv' | 'json' | undefined) => {
    if (!extension) return undefined
    const path = directory + 'tables/output-' + (tables.length + 1) + '.' + extension
    archive.text(path, text)
    tables.push(path)
    return path
  }
  const outputs = cell.outputs.map(item => {
    const output = item.output
    if (output.kind === 'stream') {
      const path = output.stream === 'stdout' && !output.truncated ? table(output.text, archiveTableExtension(output.text)) : undefined
      return { stream: output.stream, text: output.text, truncated: output.truncated, path }
    }
    if (output.kind === 'error') return { error: output.ename, message: output.evalue, traceback: output.traceback }
    if (isKernelPlotOutput(item)) {
      const media = item.output
      const path = directory + 'plots/' + kernelPlotFilename(media.mediaType, String(plots.length + 1))
      if (media.mediaType === 'image/svg+xml') archive.text(path, media.data)
      else archive.base64(path, media.data)
      plots.push(path)
      return { mediaType: media.mediaType, path, truncated: media.truncated }
    }
    if (!output.tooLarge) {
      const { mediaType, data: text, truncated } = output
      if (!truncated && mediaType === 'application/json') return { mediaType, path: table(text, 'json') }
      if (['text/plain', 'text/markdown', 'text/csv', 'text/tab-separated-values'].includes(mediaType)) {
        const expected = mediaType === 'text/csv' ? ',' : mediaType === 'text/tab-separated-values' ? '\t' : undefined
        const path = !truncated && mediaType !== 'text/markdown' ? table(text, archiveTableExtension(text, expected)) : undefined
        return { mediaType, text, truncated, path }
      }
    }
    return { mediaType: output.mediaType, omitted: true, bytes: output.bytes }
  })
  const output = directory + 'record.json'
  archive.text(output, JSON.stringify({ outputs }, null, 2))
  return { output, plots, tables, outputs }
}

export function writeExecutionEnvironment(archive: ResearchArchive, path: string, environment: ExecutionEnvironment) {
  archive.text(path, JSON.stringify({
    fingerprint: environment.id, language: environment.language, version: environment.version, platform: environment.platform,
    packages: environment.packages, packagesTotal: environment.packagesTotal,
  }, null, 2))
}

export async function packExecution(cell: Cell, inputs: readonly File[], environment?: ExecutionEnvironment): Promise<Uint8Array<ArrayBuffer>> {
  if (!canPackExecution(cell)) throw new Error(t('执行记录不完整，无法导出'))
  if (inputs.some(file => file.name.includes('/'))) throw new Error(t('输入文件名重复或无法安全解压'))
  const paths = checkedArchivePaths(inputs.map(file => file.name))
  const attachments = inputs.map((file, index) => ({ file, path: 'inputs/' + paths[index]! }))
  const archive = await createResearchArchive(attachments)
  const script = cell.language === 'R' ? 'script.R' : 'script.py'
  archive.text(script, cell.code)
  const { output, plots, tables } = recordExecution(archive, cell)
  const frozen = environment?.language === cell.language ? environment : undefined
  const environmentPath = frozen ? 'environment.json' : null
  if (frozen && environmentPath) writeExecutionEnvironment(archive, environmentPath, frozen)
  const report = 'report.html'
  const inputFiles = attachments.map(item => item.path)
  const reportFiles = [script, output, ...plots, ...tables, ...inputFiles, ...(environmentPath ? [environmentPath] : [])]
  const reportLinks = reportFiles.map(path => '<li>' + archiveLink(path) + '</li>').join('\n')
  archive.text(report, [
    '<!doctype html><html lang="en"><meta charset="utf-8"><title>EcoAI execution record</title>',
    '<main><h1>EcoAI execution record</h1>',
    '<p>Execution ' + cell.n + ' · ' + cell.language + ' · ' + cell.status + '</p>',
    '<p>The execution has not been independently rerun. Inputs were selected at export.</p>',
    '<h2>Archive files</h2><ul>' + reportLinks + '</ul></main></html>',
  ].join('\n'))
  archive.text('manifest.json', JSON.stringify({
    format: 1, language: cell.language, status: cell.status, recordedAt: cell.startedAt ?? null,
    cell: cell.n, actor: cell.who, script, output, report, plots, tables, environment: environmentPath, inputs: inputFiles,
    independentVerification: 'not_run', inputProvenance: 'user_selected_at_export',
  }, null, 2))
  archive.text('README.md', [
    '# EcoAI execution record', '',
    'Open report.html for the file index, or read manifest.json for the machine-readable record.',
    'Verify the extracted files with sha256sum -c SHA256SUMS or shasum -a 256 -c SHA256SUMS.',
    'Inputs are user-selected export-time copies. The original input contents and in-memory state have not been verified.',
    'The execution has not been independently rerun.',
  ].join('\n') + '\n')
  return archive.finish()
}
