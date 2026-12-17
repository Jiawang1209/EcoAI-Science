import { execFile } from 'node:child_process'
import { realpath } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { analyzeWithLanguageServer } from './code-language-server.js'
import { UserFacingError } from '../errors.js'
import { CodeAnalysisResult, type CodeAnalysisInput, type CodeAnalysisPoint } from '../protocol/code-analysis.js'

// Draft code is supplied as data. Only the fixed analysis program is evaluated.
const python = String.raw`
import ast, json, sys
from functools import lru_cache
from pathlib import Path

request = json.load(sys.stdin)
root, path = Path(request["root"]), Path(request["file"])
text = request["text"]
lines = text.splitlines()
result = dict(engine="Python AST", signature="", documentation="", completions=[], issues=[], definitions=[], references=[])

def utf16(line, column):
    return len(line[:column].encode("utf-16-le", "surrogatepass")) // 2

try:
    ast.parse(text)
except SyntaxError as error:
    line = error.lineno or 1
    source = lines[line - 1] if 0 < line <= len(lines) else ""
    result["issues"].append(dict(line=line, column=utf16(source, max(0, (error.offset or 1) - 1)), label=error.msg[:500]))

try:
    import jedi
except ImportError:
    print(json.dumps(result))
    sys.exit(0)

jedi.settings.auto_import_modules = []
project = jedi.Project(path=str(root), smart_sys_path=False, added_sys_path=[str(root)], load_unsafe_extensions=False)
script = jedi.Script(text, path=str(path), project=project)
result["engine"] = ("Jedi " + jedi.__version__)[:100]
line = request["line"]
source = lines[line - 1] if 0 < line <= len(lines) else ""
column = len(source.encode("utf-16-le", "surrogatepass")[:request["column"] * 2].decode("utf-16-le", "ignore"))

def attempt(fn, default):
    try:
        return fn()
    except Exception:
        return default

@lru_cache(maxsize=100)
def workspace_lines(file):
    if file.stat().st_size > 1024 * 1024:
        return []
    return file.read_text(encoding="utf-8").splitlines()

def points(items, limit):
    output = []
    seen = set()
    for item in items:
        if not item.module_path or not item.line or item.column is None:
            continue
        file = Path(item.module_path).resolve()
        if root not in file.parents or file.suffix.lower() not in (".py", ".pyw", ".pyi"):
            continue
        target_lines = lines if file == path else attempt(lambda: workspace_lines(file), [])
        if item.line > len(target_lines):
            continue
        key = (file, item.line, item.column)
        if key in seen:
            continue
        seen.add(key)
        point = dict(line=item.line, column=utf16(target_lines[item.line - 1], item.column), label=item.description[:500])
        if file != path:
            point["path"] = file.relative_to(root).as_posix()
        output.append(point)
        if len(output) >= limit:
            break
    return output

result["completions"] = attempt(lambda: list(dict.fromkeys(
    name.name for name in script.complete(line, column) if name.name and len(name.name) <= 128 and not name.name.startswith("__")
))[:100], [])
result["signature"] = attempt(lambda: script.get_signatures(line, column)[0].to_string()[:512], "")
result["documentation"] = attempt(lambda: script.help(line, column)[0].docstring()[:1500], "")
result["definitions"] = attempt(lambda: points(script.goto(line, column, follow_imports=True), 100), [])
result["references"] = attempt(lambda: points(script.get_references(line, column, scope="project", include_builtins=False), 200), [])
print(json.dumps(result))
`

const r = String.raw`
conn <- file("stdin", open="r", encoding="UTF-8")
source <- readLines(conn, warn=FALSE)
close(conn)
hex <- function(value) paste(sprintf("%02x", as.integer(charToRaw(enc2utf8(value)))), collapse="")
tryCatch({
  parsed <- parse(text=source, keep.source=TRUE)
  data <- utils::getParseData(parsed)
  if (!is.null(data)) {
    symbols <- data[data$token %in% c("SYMBOL", "SYMBOL_FUNCTION_CALL", "SYMBOL_FORMALS"), ]
    for (index in seq_len(min(nrow(symbols), 2000L))) {
      row <- symbols[index, ]
      cat(row$line1, row$col1, hex(row$text), sep="\t")
      cat("\n")
    }
  }
}, error=function(issue) cat("!", hex(conditionMessage(issue)), sep=""))
`

const inside = (workspace: string, path: string) => {
  const child = relative(workspace, path)
  return child && child !== '..' && !child.startsWith('..' + sep) && !isAbsolute(child)
}

export async function resolveEditorAnalysisPath(workspace: string, path: string | undefined, language: 'python' | 'R'): Promise<string> {
  if (!path) return join(workspace, language === 'R' ? '__ecoai_draft__.R' : '__ecoai_draft__.py')
  const requested = resolve(workspace, path)
  if (!inside(workspace, requested)) throw new UserFacingError('解释器分析仅支持当前工作区内的脚本')
  const parent = await realpath(dirname(requested))
  const target = join(parent, basename(requested))
  const canonical = await realpath(target).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return target
    throw error
  })
  if (!inside(workspace, canonical)) throw new UserFacingError('解释器分析仅支持当前工作区内的脚本')
  return canonical
}

function analyzeR(output: string, request: CodeAnalysisInput): CodeAnalysisResult {
  const result: CodeAnalysisResult = { engine: 'R parse', signature: '', documentation: '', completions: [], issues: [], definitions: [], references: [] }
  const lines = request.text.split(/\r\n|\n|\r/)
  const offsets = new Map<number, number[]>()
  const editorColumn = (line: number, column: number) => {
    const source = lines[line - 1] ?? ''
    if (!/[\t\uD800-\uDBFF]/.test(source)) return Math.min(column - 1, source.length)
    let map = offsets.get(line)
    if (!map) {
      map = []
      let offset = 0
      for (const character of source) {
        // R expands tabs to 8-column stops and counts each Unicode character once.
        const width = character === '\t' ? 8 - map.length % 8 : 1
        for (let i = 0; i < width; i++) map.push(offset)
        offset += character.length
      }
      offsets.set(line, map)
    }
    return map[column - 1] ?? source.length
  }
  if (output.startsWith('!')) {
    const detail = Buffer.from(output.slice(1), 'hex').toString('utf8')
    const location = /^<text>:(\d+):(\d+):\s*([^\n]*)/.exec(detail)
    const line = Math.max(1, Number(location?.[1] ?? request.line))
    result.issues.push({
      line,
      column: editorColumn(line, Math.max(1, Number(location?.[2] ?? 1))),
      label: (location?.[3] || detail.split('\n')[0] || 'R syntax error').slice(0, 500),
    })
    return result
  }
  const tokens: CodeAnalysisPoint[] = []
  for (const row of output.trim().split('\n')) {
    const [l, c, encoded] = row.split('\t')
    if (!encoded) continue
    const line = Number(l), rawColumn = Number(c)
    if (!Number.isSafeInteger(line) || line < 1 || !Number.isSafeInteger(rawColumn) || rawColumn < 1) continue
    tokens.push({ line, column: editorColumn(line, rawColumn), label: Buffer.from(encoded, 'hex').toString('utf8').slice(0, 500) })
  }
  result.completions = [...new Set(tokens.map(token => token.label).filter(name => name.length > 0 && name.length <= 128))].slice(0, 100)
  const hit = tokens.find(token => token.line === request.line && token.column <= request.column && token.column + token.label.length >= request.column)
  if (hit) {
    const refs = tokens.filter(token => token.label === hit.label)
    result.references = refs.slice(0, 200)
    result.definitions = refs.filter(token => /^\s*(?:<-|=(?!=))/.test(lines[token.line - 1]?.slice(token.column + token.label.length) ?? '')).slice(0, 100)
    const definition = result.definitions[0]
    if (definition) result.signature = (lines[definition.line - 1]?.match(/function\s*\([^)]*\)/)?.[0] ?? '').slice(0, 512)
  }
  return result
}

export async function analyzeEditorCode(root: string, request: CodeAnalysisInput, executable: string): Promise<CodeAnalysisResult> {
  const workspace = await realpath(root)
  const file = await resolveEditorAnalysisPath(workspace, request.path, request.language)
  if (request.languageServer) return CodeAnalysisResult.parse(await analyzeWithLanguageServer(workspace, file, request, executable))
  const isR = request.language === 'R'
  const input = isR ? request.text : JSON.stringify({ ...request, root: workspace, file })
  const output = await runEditorInterpreter(executable, isR ? ['--vanilla', '--slave', '-e', r] : ['-I', '-B', '-c', python], input)
  return CodeAnalysisResult.parse(isR ? analyzeR(output, request) : JSON.parse(output))
}

export function runEditorInterpreter(executable: string, args: string[], input: string) {
  return new Promise<string>((resolve, reject) => {
    const child = execFile(
      executable, args,
      { timeout: 12_000, killSignal: 'SIGKILL', maxBuffer: 2 * 1024 * 1024, cwd: tmpdir(), windowsHide: true },
      (error, stdout) => error ? reject(new UserFacingError(error.killed ? '解释器分析超时' : '解释器分析失败，请检查已配置的解释器')) : resolve(stdout),
    )
    child.stdin?.on('error', () => {}).end(input, 'utf8')
  })
}
