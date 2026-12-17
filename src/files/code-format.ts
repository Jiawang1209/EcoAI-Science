import { execFile } from 'node:child_process'
import { constants } from 'node:fs'
import { access } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, isAbsolute, join } from 'node:path'
import { SCRIPT_FORMAT_MAX_LENGTH, type ScriptFormatInput, type ScriptFormatResult } from '../protocol/code-format.js'

type Formatter = ScriptFormatResult['formatter']
type Failure = 'missing' | 'timeout' | 'failed' | 'size'

export class ScriptFormatError extends Error {
  constructor(readonly formatter: Formatter, readonly reason: Failure, readonly detail = '') { super(reason) }
}

const rProgram = String.raw`
if (!requireNamespace("styler", quietly=TRUE)) quit(status=42L)
styler::cache_deactivate(verbose=FALSE)
input <- file("stdin", open="r", encoding="UTF-8")
source <- readLines(input, warn=FALSE)
close(input)
cat(enc2utf8(styler::style_text(source)), sep="\n")
`

async function locateRuff(python?: string): Promise<string> {
  if (python && isAbsolute(python)) {
    const directory = dirname(python)
    const candidates = process.platform === 'win32'
      ? [join(directory, 'ruff.exe'), join(directory, 'Scripts', 'ruff.exe')]
      : [join(directory, 'ruff')]
    for (const candidate of candidates) {
      try { await access(candidate, constants.X_OK); return candidate } catch { /* Try the next install location. */ }
    }
  }
  return process.platform === 'win32' ? 'ruff.exe' : 'ruff'
}

export async function formatEditorScript(
  language: ScriptFormatInput['language'], text: string, interpreter?: string,
): Promise<ScriptFormatResult> {
  const isR = language === 'R'
  const formatter = isR ? 'styler' : 'Ruff'
  if (!text.trim()) return { formatter, text }
  if (text.length > SCRIPT_FORMAT_MAX_LENGTH) throw new ScriptFormatError(formatter, 'size')
  const executable = isR ? interpreter || 'R' : await locateRuff(interpreter)
  const args = !isR ? ['format', '--isolated', '--no-cache', '-'] :
    (/^rscript(?:\.exe)?$/i.test(basename(executable)) ? ['--vanilla', '-e', rProgram] : ['--vanilla', '--slave', '-e', rProgram])
  const output = await new Promise<string>((resolve, reject) => {
    const child = execFile(executable, args, {
      cwd: tmpdir(), encoding: 'utf8', timeout: 12_000,
      killSignal: 'SIGKILL', maxBuffer: 2 * 1024 * 1024, windowsHide: true,
    }, (error, stdout, stderr) => {
      if (error?.code === 'ENOENT' || (isR && error?.code === 42)) reject(new ScriptFormatError(formatter, 'missing'))
      else if (error?.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') reject(new ScriptFormatError(formatter, 'size'))
      else if (error?.killed) reject(new ScriptFormatError(formatter, 'timeout'))
      else if (error || !stdout.trim()) reject(new ScriptFormatError(formatter, 'failed', stderr.trim().slice(0, 500)))
      else resolve(stdout)
    })
    child.stdin?.on('error', () => {}).end(text, 'utf8')
  })
  const normalized = output.replace(/\r\n|\n|\r/g, text.includes('\r\n') ? '\r\n' : '\n')
  if (normalized.length > SCRIPT_FORMAT_MAX_LENGTH) throw new ScriptFormatError(formatter, 'size')
  return { formatter, text: normalized }
}
