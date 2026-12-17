import { realpath } from 'node:fs/promises'
import { extname } from 'node:path'
import { CodeRenameResult, type CodeRenameInput } from '../protocol/code-rename.js'
import { resolveEditorAnalysisPath, runEditorInterpreter } from './code-analysis.js'
import { readLocalCodeDocument } from './code-document.js'

const python = String.raw`
import hashlib, json, keyword, sys
from difflib import unified_diff
from pathlib import Path
from unicodedata import normalize

class InvalidRename(Exception):
    pass

def preview(request):
    try:
        import jedi
        from parso.utils import split_lines
    except ImportError:
        raise InvalidRename("jedi")

    name = request["name"]
    if not name.isidentifier() or keyword.iskeyword(normalize("NFKC", name)):
        raise InvalidRename("name")

    root, file, text = Path(request["root"]), Path(request["file"]), request["text"]
    lines = text.splitlines()
    line = request["line"]
    source = lines[line - 1] if 0 < line <= len(lines) else ""
    column = len(source.encode("utf-16-le", "surrogatepass")[:request["column"] * 2].decode("utf-16-le", "ignore"))
    jedi.settings.auto_import_modules = []
    project = jedi.Project(path=str(root), smart_sys_path=False, added_sys_path=[str(root)], load_unsafe_extensions=False)
    try:
        rename = jedi.Script(text, path=str(file), project=project).rename(line, column, new_name=name)
    except (jedi.RefactoringError, ValueError):
        raise InvalidRename("symbol")

    if rename.get_renames():
        raise InvalidRename("symbol")

    changes = rename.get_changed_files()
    if len(changes) > 10:
        raise InvalidRename("size")

    def diff_lines(code):
        lines = split_lines(code, keepends=True)
        if lines[-1] != "":
            lines[-1] += "\n"
        return lines

    output = []
    size = 0
    for path, change in changes.items():
        target = path.resolve(strict=True)
        if root not in target.parents or target.suffix.lower() not in (".py", ".pyi", ".pyw") or not target.is_file():
            raise InvalidRename("outside")
        # The before text must match Jedi's parsed source even if another process
        # edits the file while references are being collected.
        with target.open("rb") as source:
            raw = source.read(300_001)
        version = hashlib.sha256(raw).hexdigest()
        if len(raw) > 300_000:
            raise InvalidRename("size")
        if target == file and version != request["version"]:
            raise InvalidRename("changed")
        before = text if target == file else raw.decode("utf-8")
        after = change.get_new_code()
        if before == after:
            continue
        label = str(path.relative_to(root))
        diff = "".join(unified_diff(diff_lines(before), diff_lines(after), fromfile=label, tofile=label)).rstrip(" ")
        if diff != change.get_diff():
            raise InvalidRename("changed")
        size += len(before) + len(after)
        if len(after) > 300_000 or size > 200_000:
            raise InvalidRename("size")
        output.append(dict(path=target.as_posix(), version=version, before=before, after=after))
    return dict(changes=output)

try:
    print(json.dumps(preview(json.load(sys.stdin))))
except InvalidRename as error:
    print(json.dumps(dict(error=str(error))))
except (OSError, UnicodeError):
    print(json.dumps(dict(error="changed")))
`

const reasons = ['jedi', 'name', 'symbol', 'size', 'outside', 'changed'] as const
type Reason = typeof reasons[number]

export class CodeRenameError extends Error {
  constructor(readonly reason: Reason) { super(reason) }
}

export async function previewPythonRename(root: string, request: CodeRenameInput, interpreter: string) {
  const workspace = await realpath(root)
  const file = await resolveEditorAnalysisPath(workspace, request.path, 'python')
  if (!['.py', '.pyi', '.pyw'].includes(extname(file).toLowerCase())) throw new CodeRenameError('outside')
  const disk = await readLocalCodeDocument(workspace, file)
  if (disk.version !== request.version) throw new CodeRenameError('changed')
  const output = await runEditorInterpreter(interpreter, ['-I', '-B', '-c', python], JSON.stringify({ ...request, root: workspace, file }))
  const result = JSON.parse(output) as { error?: Reason }
  if (result.error && reasons.includes(result.error)) throw new CodeRenameError(result.error)
  return CodeRenameResult.parse(result)
}
