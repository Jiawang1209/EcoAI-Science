import { ensureSyntaxTree } from '@codemirror/language'
import { EditorState, type Extension } from '@codemirror/state'
import { Decoration, ViewPlugin, type DecorationSet, type EditorView, type ViewUpdate } from '@codemirror/view'
import { t } from './i18n/index.js'
import { scanRStatements } from './script-execution-range.js'

type Diagnostic = { line: number; kind: 'syntax' | 'name' }
const maxSyntaxLength = 150_000
const maxNameLength = 50_000
const constants = /^(?:True|False|None|TRUE|FALSE|NA|NULL|Inf|NaN|pi|T|F)$/

export function scriptDiagnostics(state: EditorState, language: 'python' | 'R'): Diagnostic[] {
  const { doc } = state
  if (doc.length > maxSyntaxLength) return []
  const tree = language === 'python' || doc.length <= maxNameLength ? ensureSyntaxTree(state, doc.length, 20) : null
  const lines = new Map<number, Diagnostic['kind']>()
  if (language === 'R') {
    const { uncertainAt } = scanRStatements(state)
    if (uncertainAt !== undefined) lines.set(doc.lineAt(uncertainAt).from, 'syntax')
  } else if (tree) {
    tree.iterate({ enter(node) {
      if (node.type.isError && lines.size < 40) lines.set(doc.lineAt(node.from).from, 'syntax')
    } })
  }

  if (tree && doc.length <= maxNameLength) {
    const text = doc.toString()
    const counts = new Map<string, number>()
    for (const [name] of text.matchAll(/[\p{L}_][\p{L}\p{N}_.]*/gu)) {
      counts.set(name, (counts.get(name) ?? 0) + 1)
    }
    let count = 0
    // A single bare name used in print might instead have been defined in the current kernel.
    for (const match of text.matchAll(/^[ \t]*print\(\s*([A-Za-z_]\w*)\s*\)/gm)) {
      const name = match[1]!
      if (constants.test(name) || counts.get(name) !== 1) continue
      const pos = match.index + match[0].indexOf('print')
      const start = doc.lineAt(pos).from
      if (lines.has(start) || /string|comment/i.test(tree.resolveInner(pos, 1).name)) continue
      lines.set(start, 'name')
      if (++count === 20) break
    }
  }
  return Array.from(lines, ([line, kind]) => ({ line, kind }))
}

export function editorScriptDiagnostics(language: string): Extension {
  if (language !== 'python' && language !== 'R') return []
  return ViewPlugin.fromClass(class {
    decorations: DecorationSet = Decoration.none
    private timer: ReturnType<typeof setTimeout> | undefined

    constructor(readonly view: EditorView) { this.schedule() }

    update(update: ViewUpdate) {
      if (update.docChanged || update.startState.facet(EditorState.phrases) !== update.state.facet(EditorState.phrases)) {
        this.schedule()
      }
    }

    destroy() { clearTimeout(this.timer) }

    private schedule() {
      clearTimeout(this.timer)
      this.decorations = Decoration.none
      this.timer = setTimeout(() => {
        this.decorations = Decoration.set(scriptDiagnostics(this.view.state, language).map(({ line, kind }) =>
          Decoration.line({
            class: 'cm-script-diagnostic',
            attributes: {
              'data-diagnostic': kind,
              title: kind === 'syntax' ? t('可能存在语法错误或未闭合表达式') : t('当前稿未找到定义，请确认内核中已有此名称'),
            },
          }).range(line)), true)
        this.view.dispatch({})
      }, 450)
    }
  }, { decorations: plugin => plugin.decorations })
}
