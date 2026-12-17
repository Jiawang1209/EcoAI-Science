/**
 * 变量面板的内省（②-A · K5 · S14）。
 *
 * ## 它回答的问题
 *
 * *「人能看见 agent 在这个会话里造出了什么。」*
 * 一个持久会话跑久了，命名空间里有什么只有内核自己知道——
 * 而人和 agent 共用同一个会话，**看不见就等于要靠猜**。
 *
 * ## 三条纪律
 *
 * 1. **不弄脏 Console。** 走 `silent: true` + `user_expressions`
 *    （见 `channel.probe`），结果从 reply 回来，不经 iopub 广播。
 *    直接执行一段内省代码的话，用户会看见一堆自己没写过的代码在刷屏，
 *    **而面板每刷新一次就刷一次**。
 * 2. **预览必须显式标记是否被截断**（Rho `ObjectSummary.preview_truncated`）。
 *    一个被砍过的预览看起来和完整的一模一样——**那正是最坏的地方**。
 * 3. **不支持的语言明说不支持**，不返回空列表。
 *    空列表会被读成「这个会话里没有变量」，而实情是「我们没去问」。
 *    （Python 与 R 都支持了；别的语言仍走这条。）
 *
 * ## 为什么中间套一层 base64
 *
 * `user_expressions` 回来的是 **`repr()`**：直接返回 JSON 字符串的话，
 * 拿到的是带外层引号且内部全是转义的东西，在 JS 侧反解析很脆。
 * base64 的 repr 只有外层引号、没有转义——**用一层编码换掉一整类解析 bug**。
 */

import type { KernelObjectCandidates } from '../protocol/kernel-variable-context.js'

/** 一个变量的摘要。字段照 Rho 的 `ObjectSummary` */
export interface VariableSummary {
  name: string
  /** 类型名。**内核自己说的**，不是我们猜的 */
  type: string
  previewKind?: "model"
  /** 维度／长度。拿不到就没有这个字段——**缺就是缺** */
  dimensions?: string
  preview: string
  /** **预览被砍过**。看起来和完整的一模一样，所以必须显式标注 */
  previewTruncated: boolean
  members?: string[]
}

/** 预览的字符上界。**够看出是什么，不够刷屏** */
export const PREVIEW_MAX = 200

/**
 * Python 的内省表达式。**必须是单个表达式**——`user_expressions` 只吃表达式。
 *
 * 过滤掉的四类，各有理由：
 *   - `_` 开头：IPython 自己的历史变量（`_`, `__`, `_i1` …），不是用户造的
 *   - 可调用：函数与类不是「数据」，混进来会把真正的变量淹掉
 *   - 模块：`import numpy as np` 之后 `np` 不该出现在变量面板里
 *   - **IPython 的记账名**：`In` / `Out` / `exit` / `quit` / `get_ipython`。
 *     2026-08-10 由一条真 e2e 撞出来——面板上冒出一个预览是
 *     `['', "print(...)", "raise ..."]` 的东西，**那是 `In`，
 *     装着用户执行过的每一行代码**。它不是变量，是历史，
 *     而且长得足以把真正的变量挤出视野。
 */
// user_expressions 只接受一个表达式。固定的辅助函数在独立字典中定义，
// 不覆盖用户变量，也不受用户把 list、type 或 repr 用作变量名的影响。
const pythonSummary = `
def summarize(key, value):
    typ = type(value)
    result = dict(name=key, type=type.__getattribute__(typ, '__name__'),
                  preview='', previewTruncated=False)
    try:
        if typ.__module__.split('.')[0] == 'sklearn' and hasattr(value, '__dict__'):
            result['previewKind'] = 'model'
        shape = getattr(value, 'shape', None)
        if shape is not None:
            result['dimensions'] = str(shape)
        elif hasattr(value, '__len__'):
            result['dimensions'] = str(len(value))
    except Exception:
        pass
    try:
        text = repr(value)
        result['preview'] = text[:${PREVIEW_MAX}]
        result['previewTruncated'] = len(text) > ${PREVIEW_MAX}
    except Exception:
        pass
    return result
`
const PYTHON_PROBE = `(lambda b, ns, items: (
  b.exec(${JSON.stringify(pythonSummary)}, ns),
  __import__('base64').b64encode(__import__('json').dumps([
    ns['summarize'](key, value) for key, value in items
    if b.type(key) is b.str and not key.startswith('_') and key not in ('In','Out','exit','quit','get_ipython')
    and not b.callable(value) and b.type(value) is not __import__('types').ModuleType
  ]).encode('utf-8')).decode('ascii')
)[1])(__import__('builtins'), {}, __import__('builtins').list(__import__('builtins').globals().items()))`.replace(/\n\s*/g, ' ')

/**
 * R 的内省表达式。
 *
 * ## 为什么不是 JSON
 *
 * `jsonlite` **不是 base R 的一部分**——假定它装了就是在猜用户的环境。
 * 而在 base R 里手搓 JSON（转义引号、反斜杠、换行）风险大于收益。
 *
 * 所以走**十六进制 + 分隔符**：`charToRaw` 是 base R 自带的，
 * 而**十六进制之后任何字节都安全**——预览里出现引号、反斜杠、换行
 * 都不会破坏解析。**用一层编码换掉一整类转义 bug**，
 * 与 Python 那边用 base64 是同一个理由。
 *
 * 分隔符用 `\u001f`（字段）与 `\u001e`（记录）：它们是 ASCII 里专门
 * 干这个的控制字符，而且**编码之后根本不会与内容冲突**。
 *
 * 预览取 `str()` 的输出——它是 R 里「一眼看出这是什么」的标准做法，
 * 比 `print()` 紧凑得多。
 */
const R_PROBE = `base::local({
  target <- globalenv()
  records <- vapply(ls(target), function(key) suppressWarnings(tryCatch({
    if (bindingIsActive(key, target) || grepl("[[:cntrl:]]", key)) return("")
    value <- get(key, target, inherits = FALSE)
    if (is.function(value)) return("")
    preview <- tryCatch(
      paste(utils::capture.output(utils::str(value, max.level = 0, give.attr = FALSE)), collapse = " "),
      error = function(e) "")
    dimensions <- tryCatch({
      shape <- dim(value)
      if (is.null(shape)) as.character(length(value)) else paste(shape, collapse = "x")
    }, error = function(e) "")
    fields <- gsub("[[:cntrl:]]", " ", c(class(value)[1L], dimensions, preview))
    paste(key, fields[1L], fields[2L],
          substr(fields[3L], 1L, ${PREVIEW_MAX}), nchar(preview) > ${PREVIEW_MAX}, sep = "\\037")
  }, error = function(e) "")), character(1))
  record <- paste(records[nzchar(records)], collapse = "\\036")
  paste(sprintf("%02x", as.integer(charToRaw(enc2utf8(record)))), collapse = "")
}, envir = base::new.env(parent = base::baseenv()))`
/**
 * **不要把换行压成空格。**
 *
 * 2026-08-10 踩过：拿一个「换行加空白 → 单空格」的正则去压它，会让
 * `.v <- get(...)` 与 `.p <- paste(...)` 挤在一行、中间没有分隔符，
 * R 当场 `unexpected symbol`。**R 的 `code` 本来就允许多行**——
 * 压行省的那点字节，换来的是一个只在运行时才暴露的语法错误。
 */

/**
 * 解析 R 那边的十六进制记录。
 *
 * **解析不出来返回 undefined**，与 Python 那条同一条纪律：
 * 「没解析出来」与「这个会话里没有变量」是两回事。
 */
export function parseRVariables(raw: string | undefined): VariableSummary[] | undefined {
  if (!raw) return undefined
  // IRkernel 返回 [1] "abc" 或 'abc'。不能把警告文本中的十六进制片段当作变量。
  const match = /^(?:\[1\])?(['"]?)([0-9a-f]*)\1$/i.exec(raw.replace(/\s+/g, ""))
  if (match?.[2] === undefined || match[2].length % 2 !== 0) return undefined
  const hex = match[2]
  if (!hex) return match[1] ? [] : undefined
  let text: string
  try {
    text = Buffer.from(hex, "hex").toString("utf8")
  } catch {
    return undefined
  }
  if (text === "") return []
  const out: VariableSummary[] = []
  for (const rec of text.split("\u001e")) {
    const [name, type, dims, preview, truncated, members] = rec.split("\u001f")
    if (!name || (truncated !== "TRUE" && truncated !== "FALSE")) return undefined
    out.push({
      name,
      type: type || "（内核没说类型）",
      ...(dims ? { dimensions: dims } : {}),
      preview: (preview ?? "").trim(),
      previewTruncated: truncated === "TRUE",
      ...(members ? { members: members.split("\u001d").slice(0, 500) } : {}),
    })
  }
  return out.sort((a, b) => a.name.localeCompare(b.name))
}

/**
 * 这个语言怎么问。
 *
 * Python 与 R 各有一条（编码方式不同，理由见各自的说明）。
 * **别的语言如实回 `undefined`**，界面据此说「这个内核暂不支持」——
 * **不返回空列表**：那会被读成「没有变量」。
 */
export function probeExpressionFor(language: string | undefined, symbol?: string, candidates?: KernelObjectCandidates): string | undefined {
  if (candidates === 'names') return language === 'python' ? PYTHON_OBJECT_NAMES : language === 'R' ? R_OBJECT_NAMES : undefined
  if (candidates === 'inventory') return language === 'python' ? PYTHON_INVENTORY : language === 'R' ? R_INVENTORY : undefined
  if (symbol !== undefined) {
    const hex = Buffer.from(symbol, 'utf8').toString('hex')
    if (candidates === 'exports') return language === 'R' ? rPackageProbe(hex) : undefined
    if (language === 'python') return pythonObjectProbe(hex, candidates === 'members')
    if (language === 'R') return rObjectProbe(hex, candidates === 'members')
    return undefined
  }
  if (language === "python") return PYTHON_PROBE
  if (language === "R") return R_PROBE
  return undefined
}

// Hover looks up an exact key in the shared namespace. It never evaluates draft text
// or uses a custom object's repr, __dir__, or property getters to build a preview.
const pythonObjectProbe = (hex: string, includeMembers: boolean) => `__import__('base64').b64encode(__import__('json').dumps([
  b.dict(name=key, type=label, dimensions=dimensions, preview=preview[:${PREVIEW_MAX}],
       previewTruncated=b.len(preview)>${PREVIEW_MAX}${includeMembers ? ', members=members' : ''})
  for b in [__import__('builtins')]
  for key in [b.bytes.fromhex('${hex}').decode('utf-8')]
  if key in b.globals() and not key.startswith('_') and key not in ('In','Out','exit','quit','get_ipython')
  for value in [b.globals()[key]]
  for typ in [b.type(value)]
  for label in [b.type.__getattribute__(typ,'__name__')]
  for modules in [__import__('sys').modules]
  for frame in [b.any(typ is b.vars(modules[lib]).get(cls) for lib,cls in
    (('pandas','DataFrame'),('geopandas','GeoDataFrame'),('pandas','Series')) if lib in modules)]
  for array in ['numpy' in modules and typ is b.vars(modules['numpy']).get('ndarray')]
  for dimensions in [' × '.join(b.map(b.str,value.shape)) if frame or array else
    b.str(b.len(value)) if b.any(typ is cls for cls in (b.list,b.tuple,b.dict,b.set,b.str)) else None]
  for preview in [
    ', '.join(n[:36] for n in value.columns[:8] if b.type(n) is b.str) if frame and b.hasattr(value,'columns') else
    b.str(value.dtype) if array or frame else
    ', '.join(k[:36] for k in __import__('itertools').islice(value,8) if b.type(k) is b.str) if typ is b.dict else
    ', '.join((b.str(v)[:36] if b.any(b.type(v) is cls for cls in (b.float,b.str,b.bool)) or
      b.type(v) is b.int and v.bit_length()<1024 else b.type.__getattribute__(b.type(v),'__name__')) for v in value[:6])
      if typ is b.list or typ is b.tuple else
    value[:${PREVIEW_MAX + 1}] if typ is b.str else
    b.str(value) if typ is b.float or typ is b.bool or value is None or typ is b.int and value.bit_length()<1024 else
    '('+', '.join(value.__code__.co_varnames[:value.__code__.co_argcount])+')'
      if typ is __import__('types').FunctionType else label
  ]
  ${includeMembers ? `for candidates in [
    value.columns if frame and b.hasattr(value,'columns') else
    value if typ is b.dict else b.vars(value) if typ is __import__('types').ModuleType else ()
  ]
  for members in [[n for n in __import__('itertools').islice(candidates,500)
    if b.type(n) is b.str and 0 < b.len(n) <= 128 and b.all(b.ord(c)>=32 and b.ord(c)!=127 for c in n)]]` : ''}
]).encode('utf-8')).decode('ascii')`.replace(/\n\s*/g, ' ')

const PYTHON_OBJECT_NAMES = `__import__('base64').b64encode(__import__('json').dumps([
  b.dict(name=key,type=b.type.__getattribute__(b.type(b.globals()[key]),'__name__'),preview='',previewTruncated=False)
  for b in [__import__('builtins')]
  for keys in [(k for k in b.globals() if b.type(k) is b.str and not k.startswith('_') and k not in ('In','Out','exit','quit','get_ipython'))]
  for key in __import__('itertools').islice(keys,400)
]).encode('utf-8')).decode('ascii')`.replace(/\n\s*/g, ' ')

// Capture names and table metadata without reading a cell or producing a preview.
const PYTHON_INVENTORY = `__import__('base64').b64encode(__import__('json').dumps([
  b.dict(name=key, type=b.type.__getattribute__(typ,'__name__'), preview='', previewTruncated=False,
         members=[column for column in __import__('itertools').islice(value.columns,500)
                  if b.type(column) is b.str and 0 < b.len(column) <= 128] if table else [])
  for b in [__import__('builtins')]
  for modules in [__import__('sys').modules]
  for key,value in b.list(b.globals().items())
  if b.type(key) is b.str and not key.startswith('_') and key not in ('In','Out','exit','quit','get_ipython')
     and b.len(key) <= 128 and not b.callable(value) and b.type(value) is not __import__('types').ModuleType
  for typ in [b.type(value)]
  for table in [b.any(typ is b.vars(modules[lib]).get(cls) for lib,cls in
    (('pandas','DataFrame'),('geopandas','GeoDataFrame')) if lib in modules)]
]).encode('utf-8')).decode('ascii')`.replace(/\n\s*/g, ' ')

const rObjectName = (hex: string) => `
  key <- rawToChar(as.raw(c(${hex.match(/../g)?.map(byte => '0x' + byte).join(',') ?? ''})))
  Encoding(key) <- "UTF-8"`

const encodeRObjectRecord = `paste(sprintf("%02x", as.integer(charToRaw(enc2utf8(record)))), collapse = "")`
const rMemberRecord = `
  names <- names[!is.na(names) & nzchar(names) & nchar(names) <= 128L & !grepl("[[:cntrl:]]", names)]
  record <- paste(record, paste(utils::head(names, 500L), collapse = "\\035"), sep = "\\037")`

const rObjectProbe = (hex: string, includeMembers: boolean) => `base::local({
  ${rObjectName(hex)}
  target <- globalenv()
  if (!nzchar(key) || !exists(key, target, inherits = FALSE) || bindingIsActive(key, target)) "" else {
    value <- get(key, target, inherits = FALSE)
    dimensions <- attr(value, "dim", exact = TRUE)
    fields <- attr(value, "names", exact = TRUE)
    if (is.null(dimensions)) {
      dimensions <- if (inherits(value, "data.frame")) c(.row_names_info(value, 2L), length(fields)) else
        if (!isS4(value)) length(unclass(value)) else integer()
    }
    preview <- if (is.function(value)) paste(deparse(args(value), nlines = 1L), collapse = " ") else
      if (length(fields)) paste(substr(utils::head(fields, 8L), 1L, 36L), collapse = ", ") else
      if (is.atomic(value) && !is.object(value)) paste(substr(utils::head(value, 6L), 1L, ${PREVIEW_MAX + 1}L), collapse = ", ") else
      class(value)[1L]
    preview <- gsub("[[:cntrl:]]", " ", preview)
    record <- paste(key, class(value)[1L], paste(dimensions, collapse = "x"),
                    substr(preview, 1L, ${PREVIEW_MAX}L), nchar(preview) > ${PREVIEW_MAX}L, sep = "\\037")
    ${includeMembers ? 'names <- as.character(fields)\n' + rMemberRecord : ''}
    ${encodeRObjectRecord}
  }
}, envir = base::new.env(parent = base::baseenv()))`

const rPackageProbe = (hex: string) => `base::local({
  ${rObjectName(hex)}
  if (!(key %in% loadedNamespaces())) "" else {
    names <- getNamespaceExports(key)
    record <- paste(key, "package", "", "", FALSE, sep = "\\037")
    ${rMemberRecord}
    ${encodeRObjectRecord}
  }
}, envir = base::new.env(parent = base::baseenv()))`

const R_OBJECT_NAMES = `base::local({
  keys <- utils::head(ls(globalenv()), 400L)
  keys <- keys[nchar(keys) <= 128L & !grepl("[[:cntrl:]]", keys)]
  record <- if (length(keys)) paste(paste(keys, "variable", "", "", FALSE, sep = "\\037"), collapse = "\\036") else ""
  ${encodeRObjectRecord}
}, envir = base::new.env(parent = base::baseenv()))`

const R_INVENTORY = `base::local({
  target <- globalenv()
  keys <- ls(target)
  keys <- keys[nchar(keys) <= 128L & !grepl("[[:cntrl:]]", keys)]
  records <- vapply(keys, function(key) suppressWarnings(tryCatch({
    if (bindingIsActive(key, target)) return("")
    value <- get(key, target, inherits = FALSE)
    if (is.function(value)) return("")
    fields <- if (inherits(value, "data.frame")) attr(value, "names", exact = TRUE) else character()
    fields <- fields[!is.na(fields) & nzchar(fields) & nchar(fields) <= 128L & !grepl("[[:cntrl:]]", fields)]
    type <- gsub("[[:cntrl:]]", " ", class(value)[1L])
    paste(key, type, "", "", FALSE, paste(utils::head(fields,500L), collapse = "\\035"), sep = "\\037")
  }, error = function(e) "")), character(1))
  record <- paste(records[nzchar(records)], collapse = "\\036")
  ${encodeRObjectRecord}
}, envir = base::new.env(parent = base::baseenv()))`

/** 按语言挑解析器。**两种编码，两个解析器**——各自都简单，合成一个反而绕 */
export function parseVariablesFor(
  language: string | undefined,
  raw: string | undefined,
): VariableSummary[] | undefined {
  return language === "R" ? parseRVariables(raw) : parseVariables(raw)
}

/**
 * 解析内省结果。
 *
 * 输入是 `channel.probe` 给的 `text/plain`，也就是那个 base64 字符串的
 * **`repr()`**——外面裹着一对引号。
 *
 * **解析不出来就返回 undefined**，不返回空数组：
 * 「没解析出来」与「这个会话里没有变量」是两回事。
 */
export function parseVariables(raw: string | undefined): VariableSummary[] | undefined {
  if (!raw) return undefined
  // 去掉 repr 的外层引号（单引号或双引号都可能）
  const b64 = raw.trim().replace(/^['"]|['"]$/g, "")
  let json: string
  try {
    json = Buffer.from(b64, "base64").toString("utf8")
  } catch {
    return undefined
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    return undefined
  }
  if (!Array.isArray(parsed)) return undefined

  const out: VariableSummary[] = []
  for (const item of parsed) {
    if (typeof item !== "object" || item === null) continue
    const r = item as Record<string, unknown>
    if (typeof r.name !== "string") continue
    out.push({
      name: r.name,
      type: typeof r.type === "string" ? r.type : "（内核没说类型）",
      ...(r.previewKind === "model" ? { previewKind: "model" as const } : {}),
      // **null 就是「拿不到」**，不给这个字段，而不是给一个 "null"
      ...(typeof r.dimensions === "string" ? { dimensions: r.dimensions } : {}),
      preview: typeof r.preview === "string" ? r.preview : "",
      previewTruncated: r.previewTruncated === true,
      ...(Array.isArray(r.members) ? { members: r.members.filter((name): name is string =>
        typeof name === 'string' && name.length > 0 && name.length <= 256).slice(0, 500) } : {}),
    })
  }
  // **按名字排**：面板里的顺序不该随内核内部的字典序抖动
  return out.sort((a, b) => a.name.localeCompare(b.name))
}
