import type { ResponseOf } from '../protocol/index.js'
import type { Cell } from '../protocol/notebook-cells.js'
import { isKernelPlotOutput, kernelPlotFilename } from './kernel-plot-model.js'
import { t } from './i18n/index.js'

export type ExecutionCell = Cell & { language: 'python' | 'R' }
export type ExecutionEnvironment = Extract<ResponseOf<'getEnvironment'>, { kind: 'kernel' }>
const limit = 64 * 1024 * 1024

export function canPackExecution(cell: Cell): cell is ExecutionCell {
  return Boolean(cell.languageKnown && cell.language && !cell.orphan && !cell.interrupted &&
    cell.status !== 'running' && cell.code.trim() && !cell.code.startsWith('# inspect_data') &&
    cell.outputs.length && cell.outputs.every(output => output.kernelInstanceId === cell.outputs[0]?.kernelInstanceId))
}

function inputPaths(inputs: readonly File[]): string[] {
  if (inputs.length > 100) throw new Error(t('复现包最多包含 100 个所选输入'))
  const keys = new Set<string>()
  return inputs.map(file => {
    const name = file.name.normalize('NFC')
    const key = name.toLowerCase()
    if (!name || name.length > 240 || /[<>:"/\\|?*\u0000-\u001f]/.test(name) ||
      /^[.]|[. ]$/.test(name) || /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name) || keys.has(key)) {
      throw new Error(t('输入文件名重复或无法安全解压'))
    }
    keys.add(key)
    return 'inputs/' + name
  })
}

export async function packExecution(cell: Cell, inputs: readonly File[], environment?: ExecutionEnvironment): Promise<Uint8Array<ArrayBuffer>> {
  if (!canPackExecution(cell)) throw new Error(t('执行记录不完整，无法导出'))
  const paths = inputPaths(inputs)
  const bytesOf = new TextEncoder()
  let used = inputs.reduce((bytes, file) => bytes + file.size, 0)
  const reserve = (bytes: number) => {
    used += bytes
    if (used > limit) throw new Error(t('复现包上限为 64 MiB'))
  }
  reserve(0)
  const { default: JSZip } = await import('jszip')
  const archive = new JSZip()
  const addText = (name: string, value: string) => {
    reserve(bytesOf.encode(value).byteLength)
    archive.file(name, value)
  }
  const script = cell.language === 'R' ? 'script.R' : 'script.py'
  addText(script, cell.code)
  const plots: string[] = []
  const tables: string[] = []
  const outputs = cell.outputs.map(item => {
    const output = item.output
    if (output.kind === 'stream') return { stream: output.stream, text: output.text, truncated: output.truncated }
    if (output.kind === 'error') return { error: output.ename, message: output.evalue, traceback: output.traceback }
    if (isKernelPlotOutput(item)) {
      const media = item.output
      const path = 'plots/' + kernelPlotFilename(media.mediaType, String(plots.length + 1))
      if (media.mediaType === 'image/svg+xml') addText(path, media.data)
      else {
        reserve(media.data.length)
        archive.file(path, media.data, { base64: true })
      }
      plots.push(path)
      return { mediaType: media.mediaType, path, truncated: media.truncated }
    }
    if (!output.tooLarge && !output.truncated &&
      ['text/csv', 'text/tab-separated-values', 'application/json'].includes(output.mediaType)) {
      const extension = output.mediaType === 'text/csv' ? 'csv' : output.mediaType === 'application/json' ? 'json' : 'tsv'
      const path = 'tables/output-' + (tables.length + 1) + '.' + extension
      addText(path, output.data)
      tables.push(path)
      return { mediaType: output.mediaType, path }
    }
    if (!output.tooLarge && (output.mediaType === 'text/plain' || output.mediaType === 'text/markdown')) {
      return { mediaType: output.mediaType, text: output.data, truncated: output.truncated }
    }
    return { mediaType: output.mediaType, omitted: true, bytes: output.bytes }
  })
  const output = 'record.json'
  addText(output, JSON.stringify({ outputs }, null, 2))
  const frozen = environment?.language === cell.language ? environment : undefined
  const environmentPath = frozen ? 'environment.json' : null
  if (frozen) addText('environment.json', JSON.stringify({
    fingerprint: frozen.id, language: frozen.language, version: frozen.version, platform: frozen.platform,
    packages: frozen.packages, packagesTotal: frozen.packagesTotal,
  }, null, 2))
  for (const [index, file] of inputs.entries()) archive.file(paths[index]!, await file.arrayBuffer())
  const report = 'report.html'
  const reportFiles = [script, output, ...plots, ...tables, ...paths, ...(environmentPath ? [environmentPath] : [])]
  const reportLinks = reportFiles.map(path => {
    const url = path.split('/').map(encodeURIComponent).join('/')
    const label = path.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    return '<li><a href="' + url + '">' + label + '</a></li>'
  }).join('\n')
  addText(report, [
    '<!doctype html><html lang="en"><meta charset="utf-8"><title>EcoAI execution record</title>',
    '<main><h1>EcoAI execution record</h1>',
    '<p>Execution ' + cell.n + ' · ' + cell.language + ' · ' + cell.status + '</p>',
    '<p>The execution has not been independently rerun. Inputs were selected at export.</p>',
    '<h2>Archive files</h2><ul>' + reportLinks + '</ul></main></html>',
  ].join('\n'))
  addText('manifest.json', JSON.stringify({
    format: 1, language: cell.language, status: cell.status, recordedAt: cell.startedAt ?? null,
    cell: cell.n, actor: cell.who, script, output, report, plots, tables, environment: environmentPath, inputs: paths,
    independentVerification: 'not_run', inputProvenance: 'user_selected_at_export',
  }, null, 2))
  addText('README.md', [
    '# EcoAI execution record', '',
    'Open report.html for the file index, or read manifest.json for the machine-readable record.',
    'Verify the extracted files with sha256sum -c SHA256SUMS or shasum -a 256 -c SHA256SUMS.',
    'Inputs are user-selected export-time copies. The original input contents and in-memory state have not been verified.',
    'The execution has not been independently rerun.',
  ].join('\n') + '\n')
  const checksums: string[] = []
  for (const path of Object.keys(archive.files).sort()) {
    const entry = archive.file(path)
    if (!entry) continue
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', await entry.async('arraybuffer')))
    checksums.push(Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('') + '  ' + path)
  }
  addText('SHA256SUMS', checksums.join('\n') + '\n')
  return new Uint8Array(await archive.generateAsync({ type: 'arraybuffer' }))
}
