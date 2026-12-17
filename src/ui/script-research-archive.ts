import type { Cell } from '../protocol/notebook-cells.js'
import { recordExecution, writeExecutionEnvironment, type LoadExecutionEnvironment } from './execution-reproduction-pack.js'
import { t } from './i18n/index.js'
import { archiveLink, archiveURL, checkedArchivePaths, createResearchArchive, escapeArchiveHTML, type ArchiveAttachment } from './research-archive-writer.js'
import { executionsForScript } from './script-execution-history.js'
import type { CodeDocument, EditorExecution } from './state/code-editor.js'

type ArchiveDocument = Pick<CodeDocument, 'id' | 'text' | 'language'>

export function matchingArchiveExecutions(doc: ArchiveDocument, runs: readonly EditorExecution[], cells: readonly Cell[]) {
  return executionsForScript(runs, cells, doc.id).filter(({ run, cell }) =>
    run.language === doc.language && run.snapshot === doc.text && !cell.interrupted &&
    run.code === cell.code && (run.selection ? doc.text.includes(run.code) : run.code === doc.text) &&
    cell.outputs.every(item => item.kernelInstanceId === cell.outputs[0]?.kernelInstanceId),
  ).reverse()
}

function scriptArchiveNotes(text: string, language: 'R' | 'python') {
  const references = language === 'python'
    ? /^ *(?:from|import)[ \t]+([a-zA-Z_]\w*)/gm
    : /\b(?:library|require)\s*\(\s*["']?([\w.]+)|\b([a-zA-Z][\w.]*)\s*::/g
  const dependencies = [...new Set(Array.from(text.matchAll(references), match => (match[1] ?? match[2])!))].slice(0, 40)
  const warnings: string[] = []
  if (/["'](?:\/|[a-z]:[\\/]|~\/)/i.test(text)) warnings.push('Review absolute paths before moving the script.')
  const random = language === 'R' ? /\b(?:sample|rnorm|runif)\s*\(/ : /\brandom\b|\.sample\s*\(/
  const seed = language === 'R' ? /\bset\.seed\s*\(/ : /\.seed\s*\(|random_state\s*=|default_rng\s*\(\s*\d/
  if (random.test(text) && !seed.test(text)) warnings.push('Review the random seed for reproducible results.')
  if (/\b(?:setwd|chdir|install\.packages|system|unlink|remove|rmtree)\s*\(/.test(text)) {
    warnings.push('Review changes to working directories, packages or local files before running.')
  }
  return { dependencies, warnings }
}

export async function packScriptArchive(
  doc: ArchiveDocument, runs: readonly EditorExecution[], cells: readonly Cell[],
  project?: { inputs: readonly ArchiveAttachment[]; loadEnvironment: LoadExecutionEnvironment },
  signal?: AbortSignal,
): Promise<Uint8Array<ArrayBuffer>> {
  if (!doc.text.trim() || (doc.language !== 'R' && doc.language !== 'python')) throw new Error(t('请选择有内容的 R 或 Python 脚本'))
  const extension = doc.language === 'R' ? '.R' : '.py'
  const script = 'script' + extension
  const inputs = project?.inputs ?? []
  const paths = checkedArchivePaths(inputs.map(input => input.path), [
    'script.R', 'script.py', 'manifest.json', 'report.html', 'README.md', 'SHA256SUMS', 'runs', 'environment',
  ])
  const archive = await createResearchArchive(inputs.map((input, index) => ({ ...input, path: paths[index]! })))
  archive.text(script, doc.text)
  const environments = new Map<string, string | null>()
  const executions = []
  const sections: string[] = []
  for (const { run, cell } of matchingArchiveExecutions(doc, runs, cells)) {
    signal?.throwIfAborted()
    const directory: string = 'runs/' + String(executions.length + 1).padStart(3, '0') + '/'
    const source = run.selection ? directory + 'selection' + extension : script
    if (run.selection) archive.text(source, run.code)
    const { output, plots, tables, outputs } = recordExecution(archive, cell, directory)
    let environment: string | null = null
    const instance = cell.outputs[0]?.kernelInstanceId
    if (project && instance) {
      const key = run.language + ':' + instance
      if (!environments.has(key)) {
        const frozen = await project.loadEnvironment(run.language, instance).catch(() => undefined)
        signal?.throwIfAborted()
        let path: string | null = null
        if (frozen?.language === run.language) {
          path = 'environment/kernel-' + (environments.size + 1) + '.json'
          writeExecutionEnvironment(archive, path, frozen)
        }
        environments.set(key, path)
      }
      environment = environments.get(key) ?? null
    }
    executions.push({
      number: cell.n, source, firstLine: run.selection?.line ?? 1, status: cell.status,
      recordedAt: run.at, elapsedMs: run.elapsedMs, record: output, plots, tables, environment,
    })
    const preview = outputs.flatMap(item => {
      if (typeof item.text === 'string') return [item.text.slice(0, 2000)]
      if (item.error) return [item.error + ': ' + item.message]
      return []
    }).slice(0, 6).join('\n')
    const links = [source, output, ...tables, ...(environment ? [environment] : [])].map(archiveLink).join(' · ')
    sections.push([
      '<section><h2>Execution ' + cell.n + ' · ' + cell.status + '</h2>',
      '<p>' + (run.selection ? 'Selection at line ' + run.selection.line : 'Whole script') + ' · ' + links + '</p>',
      ...(preview ? ['<pre>' + escapeArchiveHTML(preview) + '</pre>'] : []),
      ...plots.map((path, index) => '<figure><img loading="lazy" src="' + archiveURL(path) +
        '" alt="Figure ' + (index + 1) + '"><figcaption>' + archiveLink(path) + '</figcaption></figure>'),
      '</section>',
    ].join('\n'))
  }
  signal?.throwIfAborted()
  const report = 'report.html'
  const { dependencies, warnings } = scriptArchiveNotes(doc.text, doc.language)
  archive.text(report, [
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
    "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; img-src 'self' file:; style-src 'unsafe-inline'; base-uri 'none'\">",
    '<title>EcoAI script research archive</title><style>body{font:16px system-ui;margin:2rem auto;padding:0 1rem;max-width:70ch}img{max-width:100%;height:auto}pre{white-space:pre-wrap;overflow-wrap:anywhere}section{border-top:1px solid #aaa;margin-top:1.5rem}</style>',
    '<main><h1>EcoAI script research archive</h1><p>Script: ' + archiveLink(script) + '</p>',
    '<p>Independent verification: pending. Input files are export-time copies.</p>',
    ...(dependencies.length ? ['<p>Inferred dependencies: ' + dependencies.map(escapeArchiveHTML).join(', ') + '.</p>'] : []),
    ...(warnings.length ? ['<h2>Script review</h2><ul>' + warnings.map(warning => '<li>' + warning + '</li>').join('') + '</ul>'] : []),
    ...(paths.length ? ['<h2>Inputs</h2><ul>' + paths.map(path => '<li>' + archiveLink(path) + '</li>').join('') + '</ul>'] : []),
    ...(sections.length ? sections : ['<p>Matching recorded executions: 0.</p>']),
    '</main></html>',
  ].join('\n'))
  archive.text('manifest.json', JSON.stringify({
    format: 2, script, language: doc.language, report, inputs: paths, executions, dependencies, warnings,
    independentVerification: 'not_run', inputProvenance: 'user_selected_at_export',
  }, null, 2))
  archive.text('README.md', [
    '# EcoAI script research archive', '',
    'Open report.html to browse the evidence and figures, or manifest.json for the full file index.',
    'Verify the extracted files with sha256sum -c SHA256SUMS or shasum -a 256 -c SHA256SUMS.',
    'Input files are copies selected during export. Independent verification is pending.',
  ].join('\n') + '\n')
  return archive.finish()
}
