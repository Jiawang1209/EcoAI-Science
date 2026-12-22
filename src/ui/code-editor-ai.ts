import { splitLinkedScriptPrompt } from '../protocol/script-context.js'
export { splitLinkedScriptPrompt } from '../protocol/script-context.js'
import { diffLines } from 'diff'
import type { TranscriptItem } from '../protocol/index.js'
import type { CodeDocument, CodeSelection } from './state/code-editor.js'
import type { EditorCodeQuote, KernelPlotQuote } from './state/selection-quotes.js'
import type { PlotRedrawSource } from './plot-redraw.js'
import { t, tf } from './i18n/index.js'

export interface ScriptEditRequest {
  source?: 'linked' | 'insert' | 'reference'
  referenceQuote?: EditorCodeQuote | KernelPlotQuote
  redraw?: PlotRedrawSource
  id: string
  documentId: string
  scopeKey: string
  sessionId?: string | undefined
  language: string
  label: string
  baseline: string
  selection: CodeSelection
  prompt: string
}

/** The link badge and the send path must agree on the complete retained snapshot. */
export function pendingScriptEdits(requests: readonly ScriptEditRequest[], scopeKey: string, text: string) {
  if (!text.includes('<!-- dawn-script-edit:')) return []
  const draft = text.replace(/\r\n?/g, '\n')
  return requests.filter(request => request.scopeKey === scopeKey && request.source !== 'linked' &&
    draft.includes(request.prompt.replace(/\r\n?/g, '\n')))
}

export interface ScriptDiffLine {
  kind: 'context' | 'add' | 'del'
  text: string
  oldLine?: number
  newLine?: number
}

const MAX_CONTEXT_BYTES = 128 * 1024
export function scriptDiffBlockStarts(lines: readonly ScriptDiffLine[]): number[] {
  return lines.flatMap((line, index) =>
    line.kind !== 'context' && (index === 0 || lines[index - 1]?.kind === 'context') ? [index] : [])
}

const MAX_SCRIPT_BYTES = 1024 * 1024
const MAX_DIFF_LINES = 20_000
const encoder = new TextEncoder()
const marker = (id: string) => `<!-- dawn-script-edit:${id} -->`
const anyMarker = /<!-- dawn-script-edit:[A-Za-z0-9_-]+ -->/

export function hasScriptEditContext(text: string): boolean { return anyMarker.test(text) }

/** CodeMirror positions count a CRLF separator as one character, unlike the raw source. */
function rawOffset(text: string, position: number): number {
  if (!Number.isSafeInteger(position) || position < 0) throw new Error(t("选区已变化，请重新选择代码后带入对话"))
  let raw = 0, logical = 0
  while (logical < position && raw < text.length) {
    raw += text[raw] === '\r' && text[raw + 1] === '\n' ? 2 : 1
    logical++
  }
  if (logical !== position) throw new Error(t("选区已变化，请重新选择代码后带入对话"))
  return raw
}

function rawRange(baseline: string, selection: CodeSelection): { from: number; to: number } {
  const from = rawOffset(baseline, selection.from), to = rawOffset(baseline, selection.to)
  if (to <= from || baseline.slice(from, to) !== selection.text) throw new Error(t("选区已变化，请重新选择代码后带入对话"))
  return { from, to }
}

function fenced(text: string, language: string, fence: string): string {
  return `${fence}${language}\n${text}${text.endsWith('\n') ? '' : '\n'}${fence}`
}

function validateContext(doc: CodeDocument, id: string) {
  if (encoder.encode(doc.text).byteLength > MAX_CONTEXT_BYTES) throw new Error(t("脚本过大，无法完整带入对话（上限 128 KiB）"))
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) throw new Error(t("代码修改请求无效"))
}

function contextFormat(doc: CodeDocument) {
  const fence = '`'.repeat((doc.text.match(/`+/g) ?? []).reduce((length, run) => Math.max(length, run.length + 1), 3))
  const language = /^[A-Za-z0-9_+.-]{1,32}$/.test(doc.language) ? doc.language : 'text'
  return { fence, language }
}

/** Keep selected requests immutable through paste, mention and attachment processing too. */
export function protectScriptEditPrompt(request: ScriptEditRequest, text: string): string {
  const canonical = (value: string) => value.replace(/\r\n?/g, '\n')
  const input = canonical(text), context = canonical(request.prompt)
  const from = input.indexOf(context)
  if (from < 0 || input.indexOf(context, from + context.length) >= 0) throw new Error(t("代码修改请求无效"))
  const instruction = input.slice(0, from) + input.slice(from + context.length)
  const start = `<!-- dawn-linked-script:${request.id}:`
  const end = `<!-- dawn-linked-script-end:${request.id} -->`
  if ([instruction, request.prompt, request.label].some(value => value.includes(start) || value.includes(end))) throw new Error(t("代码修改请求无效"))
  return `${instruction}\n\n${start}${encodeURIComponent(request.label)} -->\n\n${request.prompt}\n\n${end}`
}

/** A fresh snapshot for a single composer submission; it never changes the document. */
export function createLinkedScriptEditRequest(doc: CodeDocument, label: string, instruction: string, id: string = crypto.randomUUID()): ScriptEditRequest {
  validateContext(doc, id)
  // Generated IDs cannot occur in user/source boundaries. Fail closed for a supplied colliding ID.
  const start = `<!-- dawn-linked-script:${id}:`
  const end = `<!-- dawn-linked-script-end:${id} -->`
  if ([instruction, doc.text, label].some(text => text.includes(start) || text.includes(end))) throw new Error(t("代码修改请求无效"))
  const { fence, language } = contextFormat(doc)
  const selection = { from: 0, to: doc.text.replace(/\r\n/g, '\n').length, text: doc.text }
  const context = [
    tf("当前对话关联的脚本：{0}。以下是本次发送时的完整草稿（包含未保存修改），请以此为准，不要使用历史回复中的旧版本。", JSON.stringify(label)),
    fenced(doc.text, language, fence),
    t("脚本快照提供本轮上下文。要求修改时，返回一个与原脚本语言一致的完整代码块，保留无关代码，由我查看差异后应用。要求运行、分析或绘图时，按本轮要求和现有权限执行并检查结果。解释或讨论时直接回答。"),
    marker(id),
  ].join('\n\n')
  const prompt = `${instruction}\n\n${start}${encodeURIComponent(label)} -->\n\n${context}\n\n${end}`
  return { id, documentId: doc.id, scopeKey: doc.scope.key, sessionId: doc.scope.sessionId, language: doc.language, label, baseline: doc.text, selection, source: 'linked', prompt }
}

export function createScriptEditRequest(doc: CodeDocument, label: string, id: string = crypto.randomUUID(), reference = false): ScriptEditRequest {
  if ((doc.selection?.rangeCount ?? 1) > 1) throw new Error(t('请只保留一个光标或选区'))
  if (!doc.selection || doc.selection.to <= doc.selection.from) throw new Error(t("请先选择要修改的代码"))
  validateContext(doc, id)
  rawRange(doc.text, doc.selection)
  const logicalText = doc.text.replace(/\r\n/g, '\n')
  const selection = {
    ...doc.selection,
    fromLine: logicalText.slice(0, doc.selection.from).split('\n').length,
    toLine: logicalText.slice(0, doc.selection.to - 1).split('\n').length,
  }
  const { fence, language } = contextFormat(doc)
  const prompt = [
    tf("请基于当前脚本的完整草稿修改选中的代码：{0}，L{1}–{2}。", JSON.stringify(label), selection.fromLine, selection.toLine),
    t("完整草稿（包含未保存修改）："),
    fenced(doc.text, language, fence),
    t("需要修改的选区："),
    fenced(selection.text, language, fence),
    reference ? t("完整草稿用于理解上下文。请仅返回一个与原脚本语言一致的代码块，内容为替换选区的代码，保留所需缩进。我会查看差异后应用。") :
      t("请结合完整草稿理解变量、依赖和绘图对象。要求修改时以选区为重点，保留无关代码，返回一个与原脚本语言一致的完整代码块，由我查看差异后应用。要求运行、分析或绘图时，按本轮要求和现有权限执行并检查结果。"),
    ...(reference ? [`<!-- dawn-script-reference:${id} -->`] : []),
    marker(id),
  ].join('\n\n')
  return { ...(reference ? {source: 'reference' as const} : {}), id, documentId: doc.id, scopeKey: doc.scope.key,
    sessionId: doc.scope.sessionId, language: doc.language, label, baseline: doc.text, selection, prompt }
}

export function referencedScriptRequestId(text: string): string | undefined {
  const context = splitLinkedScriptPrompt(text)?.context
  return context ? /\n\n<!-- dawn-script-reference:([A-Za-z0-9_-]{1,128}) -->\n\n<!-- dawn-script-edit:\1 -->$/.exec(context)?.[1] : undefined
}

export function referencedSelection(doc: CodeDocument, from: number, to: number, quoted: string): CodeSelection {
  const text = doc.text.slice(rawOffset(doc.text, from), rawOffset(doc.text, to))
  const canonical = (value: string) => value.replace(/\r\n?/g, '\n')
  if (from >= to || canonical(text) !== canonical(quoted)) throw new Error(t("选区已变化，请重新选择代码后带入对话"))
  return {from, to, text}
}

/** Questions and restrictions take priority over edit verbs in the same message. */
function isEditDiscussion(text: string): boolean {
  return /[?？]|如何|怎么|怎样|什么|有何|吗|能否|可否|是否|能不能|可不可以|行不行|解释|示例|建议|只看|不要|不用|无需|不需要|不必|别(?:改|修改|运行|执行|重绘)|先不|暂不|不修改|不运行|不执行|不重绘|不改|禁止/.test(text)
    || /\b(?:why|how|what|should|can|could|would|explain|example|avoid|without|don['’]t|not|never)\b/i.test(text)
}

/** Only explicit edits acquire a writable script snapshot. */
export function requestsScriptChange(text: string, target: 'script' | 'plot' = 'script'): boolean {
  if (isEditDiscussion(text)) return false
  const instruction = text.trim().replace(/^(?:(?:请|麻烦|帮我|帮忙|我希望你?|我想(?:请你)?|现在|直接|继续|先|只|仅)\s*)+/, '')
  if (/^(?:修改|改成|改为|改一下|改写|改下|重写|修复|修正|重构|优化|替换|删除|调整|加上|添加|增加|去掉|换成|换为|设置为|(?:please\s+)?(?:edit|change|rewrite|fix|replace|refactor|remove|update|add|set)\b)/i.test(instruction)) return true
  if (/^(?:把|将|给|为|在)[^，。\n]{1,80}(?:改成|改为|改得|改一下|修改|替换|调整|重写|重构|优化|换成|换为|设为|设置为|去掉|增加|添加|加上|删除)/.test(instruction)) return true
  return target === 'plot' && (
    /^(?:(?:把|将|给|为|在)[^，。\n]{1,80})?(?:重绘|改颜色|改字体|改小|改下|换个|变成|调成|移到|调大|调小)/.test(instruction)
    || /^(?:please\s+)?(?:redraw|replot|make)\b/i.test(instruction)
  )
}

/** Capture the end of the original cursor line before handing the draft to chat. */
export function createScriptInsertRequest(doc: CodeDocument, label: string, cursor: number, id: string = crypto.randomUUID()): ScriptEditRequest {
  validateContext(doc, id)
  rawOffset(doc.text, cursor)
  const logical = doc.text.replace(/\r\n/g, '\n')
  const newline = logical.indexOf('\n', cursor)
  const anchor = newline < 0 ? logical.length : newline
  const prefix = logical.slice(0, anchor)
  const line = prefix.split('\n').length + (prefix && !prefix.endsWith('\n') ? 1 : 0)
  const { fence, language } = contextFormat(doc)
  const prompt = [
    tf('请按我的要求为 {0} 生成要插入 L{1} 的新代码，保留原有代码。', JSON.stringify(label), line),
    t("完整草稿（包含未保存修改）："),
    fenced(doc.text, language, fence),
    t('请只返回一个与原脚本语言一致的代码块，包含新增代码和所需缩进。不要调用工具、写入文件或运行代码。'),
    marker(id),
  ].join('\n\n')
  return {
    source: 'insert', id, documentId: doc.id, scopeKey: doc.scope.key, sessionId: doc.scope.sessionId,
    language: doc.language, label, baseline: doc.text, prompt,
    selection: { from: anchor, to: anchor, text: '', fromLine: line, toLine: line },
  }
}

function precedingUser(items: readonly TranscriptItem[], replyId: string): Extract<TranscriptItem, { type: 'turn' }> | undefined {
  const target = items.findIndex(item => item.id === replyId)
  const reply = items[target]
  if (reply?.type !== 'turn' || reply.who !== 'agent' || !reply.final) return undefined
  for (let index = target - 1; index >= 0; index--) {
    const user = items[index]!
    if (user.type !== 'turn' || user.who !== 'user' || user.id.startsWith('echo:')) continue
    if (!user.final) return undefined
    return user
  }
  return undefined
}

/** Keep expired edit responses distinct from ordinary standalone code examples. */
export function scriptEditReplyHasContext(items: readonly TranscriptItem[], replyId: string): boolean {
  const user = precedingUser(items, replyId)
  return !!user && anyMarker.test(user.text.replace(/^>.*$/gm, ''))
}

/** A reply is linked by its actual preceding user turn, never by the latest pending request. */
export function scriptEditForReply(requests: readonly ScriptEditRequest[], items: readonly TranscriptItem[], scopeKey: string, replyId: string): ScriptEditRequest | undefined {
  const user = precedingUser(items, replyId)
  if (!user) return undefined
  // Textareas normalize CRLF and standalone CR to LF before the composer sends.
  // Canonicalize the comparison only; the original script snapshot remains byte-exact.
  const canonical = (text: string) => text.replace(/\r\n?/g, '\n')
  const userText = canonical(user.text)
  const matching = requests.flatMap(request => {
    if (request.scopeKey !== scopeKey) return []
    const linked = request.source === 'linked' ? splitLinkedScriptPrompt(request.prompt) : undefined
    if (request.source === 'linked' && !linked) return []
    // Composer attachment references may change in the instruction. The generated snapshot stays exact.
    const context = canonical(linked ? request.prompt.slice(linked.instruction.length) : request.prompt)
    if (!userText.includes(context)) return []
    return [{ request, context, instruction: linked?.instruction }]
  })
  if (matching.length !== 1) return undefined
  const { request, context, instruction } = matching[0]!
  if (userText.indexOf(context) !== userText.lastIndexOf(context)) return undefined
  const outside = userText.replace(context, '').replace(/^>.*$/gm, '')
  // A literal marker in the original instruction is prose, not a second attached request.
  // Count occurrences so extra expired/unknown contexts (including duplicate markers) still fail closed.
  if (instruction !== undefined) {
    const markers = (text: string): string[] => text.match(/<!-- dawn-script-edit:[A-Za-z0-9_-]+ -->/g) ?? []
    const allowed = markers(instruction)
    for (const marker of markers(outside)) {
      const index = allowed.indexOf(marker)
      if (index < 0) return undefined
      allowed.splice(index, 1)
    }
  } else if (anyMarker.test(outside)) return undefined
  return request
}

function normalizeReplacement(code: string, replaced: string, baseline: string): string {
  let normalized = code.replace(/\r\n/g, '\n')
  // Fenced Markdown contributes a terminal newline even for a source range without one.
  if (!replaced.endsWith('\n') && normalized.endsWith('\n')) normalized = normalized.slice(0, -1)
  return baseline.includes('\r\n') ? normalized.replace(/\n/g, '\r\n') : normalized
}

export function scriptEditResult(request: ScriptEditRequest, code: string, mode: 'document' | 'selection'): string {
  if (code.length > MAX_SCRIPT_BYTES || encoder.encode(code).byteLength > MAX_SCRIPT_BYTES) throw new Error(t("修改后的脚本过大，无法查看差异或应用"))
  let candidate: string
  if (request.source === 'insert') {
    if (!code.trim()) throw new Error(t('没有可插入的代码'))
    const at = rawOffset(request.baseline, request.selection.from)
    const prefix = request.baseline.slice(0, at)
    const suffix = request.baseline.slice(at)
    const newline = request.baseline.includes('\r\n') ? '\r\n' : '\n'
    const separator = prefix && !prefix.endsWith('\n') ? newline : ''
    const terminal = !suffix && request.baseline.endsWith('\n') ? newline : ''
    candidate = prefix + separator + normalizeReplacement(code, '', request.baseline) + terminal + suffix
  } else if (mode === 'document' && request.source !== 'reference') candidate = normalizeReplacement(code, request.baseline, request.baseline)
  else if (mode === 'selection' || request.source === 'reference') {
    const range = rawRange(request.baseline, request.selection)
    candidate = request.baseline.slice(0, range.from) + normalizeReplacement(code, request.selection.text, request.baseline) + request.baseline.slice(range.to)
  } else throw new Error(t("代码修改请求无效"))
  if (encoder.encode(candidate).byteLength > MAX_SCRIPT_BYTES) throw new Error(t("修改后的脚本过大，无法查看差异或应用"))
  return candidate
}

/** Use the exact replacement shown in the review, independent of the cursor
 * after applying it. CodeMirror counts CRLF as a single character. */
export function reviewedExecution(request: ScriptEditRequest, candidate: string, mode: 'document' | 'selection') {
  if (request.redraw || request.referenceQuote?.source.kind === 'plot' || !candidate.trim()) return
  if (mode === 'document' && request.source !== 'reference') return 'all' as const
  const range = rawRange(request.baseline, request.selection)
  const prefix = request.baseline.slice(0, range.from)
  const suffix = request.baseline.slice(range.to)
  if (!candidate.startsWith(prefix) || !candidate.endsWith(suffix)) return
  const text = candidate.slice(prefix.length, candidate.length - suffix.length)
  if (!text.trim() || text === request.selection.text) return
  const from = request.selection.from
  const fromLine = prefix.split('\n').length
  const toLine = fromLine + text.replace(/\r?\n$/, '').split('\n').length - 1
  return { from, to: from + text.replace(/\r\n/g, '\n').length, text, fromLine, toLine }
}

export function scriptEditDiff(before: string, after: string): ScriptDiffLine[] {
  if (before.length > MAX_SCRIPT_BYTES || after.length > MAX_SCRIPT_BYTES || encoder.encode(before).byteLength > MAX_SCRIPT_BYTES || encoder.encode(after).byteLength > MAX_SCRIPT_BYTES) {
    throw new Error(t("差异过大，请缩小修改范围后重试"))
  }
  let lineCount = 2
  for (const text of [before, after]) for (let index = 0; index < text.length; index++) {
    if (text.charCodeAt(index) === 10 && ++lineCount > MAX_DIFF_LINES) throw new Error(t("差异过大，请缩小修改范围后重试"))
  }
  const changes = diffLines(before, after, { timeout: 150, maxEditLength: 10_000 })
  if (!changes) throw new Error(t("差异过大，请缩小修改范围后重试"))
  let oldLine = 1, newLine = 1
  const result: ScriptDiffLine[] = []
  for (const change of changes) {
    const lines = change.value.split('\n')
    if (lines.at(-1) === '') lines.pop()
    for (const line of lines) {
      const text = line.replace(/\r$/, '')
      if (change.added) result.push({ kind: 'add', text, newLine: newLine++ })
      else if (change.removed) result.push({ kind: 'del', text, oldLine: oldLine++ })
      else result.push({ kind: 'context', text, oldLine: oldLine++, newLine: newLine++ })
    }
  }
  return result
}
