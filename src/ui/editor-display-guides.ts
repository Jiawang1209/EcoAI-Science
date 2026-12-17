import { syntaxTree } from '@codemirror/language'
import { StateEffect, type Range } from '@codemirror/state'
import { Decoration, ViewPlugin, type EditorView, type ViewUpdate } from '@codemirror/view'
import { scriptEditDiff } from './code-editor-ai.js'
import { scriptOutline, type ScriptSymbol } from './script-outline.js'

const bracketMarks = [0, 1, 2].map(depth => Decoration.mark({ class: 'cm-script-bracket-' + depth }))
const indentationMarks = {
  2: Decoration.mark({ class: 'cm-script-indent-two' }),
  4: Decoration.mark({ class: 'cm-script-indent-four' }),
}
const changedLine = Decoration.line({ class: 'cm-script-changed' })
const changedLinesEffect = StateEffect.define<ReadonlySet<number>>()
const pairs = new Map([[')', '('], [']', '['], ['}', '{']])
const maxDocumentForDiff = 250_000

export function changedCodeLines(saved: string | undefined, text: string): ReadonlySet<number> {
  const changed = new Set<number>()
  if (saved === undefined || saved === text || Math.max(saved.length, text.length) > maxDocumentForDiff) return changed
  try {
    let nextLine = 1
    const lines = scriptEditDiff(saved, text)
    for (const line of lines) {
      if (line.kind === 'del') changed.add(nextLine)
      else {
        if (line.kind === 'add') changed.add(nextLine)
        nextLine++
      }
    }
    if (changed.delete(nextLine)) changed.add(Math.max(1, nextLine - 1))
  } catch { /* Keep the editor usable for drafts beyond the diff budget. */ }
  return changed
}

function viewportGuides(view: EditorView, changed: ReadonlySet<number>) {
  const marks: Range<Decoration>[] = []
  const { doc, tabSize } = view.state
  const { visibleRanges } = view
  const tree = syntaxTree(view.state)
  const indent = tabSize === 2 ? indentationMarks[2] : indentationMarks[4]
  const seen = new Set<number>()
  for (const { from, to } of visibleRanges) {
    for (let number = doc.lineAt(from).number; number <= doc.lines && seen.size < 2000; number++) {
      const line = doc.line(number)
      if (line.from > to) break
      if (seen.has(number)) continue
      seen.add(number)
      if (changed.has(number)) marks.push(changedLine.range(line.from))
      const prefix = /^[ \t]+/.exec(line.text)?.[0]
      if (prefix && /\t| {2}/.test(prefix) && prefix.length < 3000) marks.push(indent.range(line.from, line.from + prefix.length))
    }
  }

  // Look behind the viewport so multiline matching pairs keep the same color.
  const first = visibleRanges[0]
  if (!first) return Decoration.set(marks, true)
  const from = Math.max(0, first.from - 16_000)
  const to = Math.min(tree.length, from + 60_000, visibleRanges.at(-1)!.to)
  if (to <= from) return Decoration.set(marks, true)
  const stack: string[] = []
  let budget = 4000
  let interval = 0
  for (const match of doc.sliceString(from, to).matchAll(/[()\[\]{}]/g)) {
    if (--budget < 0) break
    const position = from + match.index
    let node = tree.resolveInner(position, 1)
    let literal = false
    for (; node.parent; node = node.parent) {
      if (/string|comment/i.test(node.name)) { literal = true; break }
    }
    if (literal) continue
    const bracket = match[0]
    const opening = pairs.get(bracket)
    if (opening && stack.at(-1) === opening) stack.pop()
    while (interval < visibleRanges.length && position >= visibleRanges[interval]!.to) interval++
    const range = visibleRanges[interval]
    if (range && position >= range.from) {
      marks.push(bracketMarks[stack.length % bracketMarks.length]!.range(position, position + 1))
    }
    if (!opening) stack.push(bracket)
  }
  return Decoration.set(marks, true)
}

export function displayScriptGuides(saved: string | undefined, language: 'python' | 'R') {
  return ViewPlugin.fromClass(class {
    decorations = Decoration.none
    private changed: ReadonlySet<number> = new Set()
    private changeTimer?: ReturnType<typeof setTimeout>
    private scopeTimer?: ReturnType<typeof setTimeout>
    private outline: readonly ScriptSymbol[] | undefined
    private readonly badge = document.createElement('span')
    private readonly onScroll = () => this.scheduleScope()

    constructor(readonly view: EditorView) {
      this.badge.className = 'cm-script-scope'
      this.badge.hidden = true
      view.dom.appendChild(this.badge)
      view.scrollDOM.addEventListener('scroll', this.onScroll, { passive: true })
      this.decorations = viewportGuides(view, this.changed)
      this.scheduleChanges()
      this.scheduleScope()
    }

    private scheduleChanges() {
      clearTimeout(this.changeTimer)
      if (saved === undefined || Math.max(saved.length, this.view.state.doc.length) > maxDocumentForDiff) return
      this.changeTimer = setTimeout(() => {
        this.view.dispatch({ effects: changedLinesEffect.of(changedCodeLines(saved, this.view.state.sliceDoc())) })
      }, 120)
    }

    private scheduleScope() {
      clearTimeout(this.scopeTimer)
      this.scopeTimer = setTimeout(() => {
        const { state, scrollDOM } = this.view
        const line = state.doc.lineAt(this.view.lineBlockAtHeight(scrollDOM.scrollTop).from).number
        if (line === 1 || state.doc.length > 100_000) {
          this.badge.hidden = true
          return
        }
        this.outline ??= scriptOutline(state, language)
        const enclosing = this.outline?.findLast(symbol => symbol.kind === 'function' && symbol.line < line && symbol.end >= line)
        this.badge.hidden = !enclosing
        this.badge.textContent = enclosing?.name ?? ''
      }, 100)
    }

    update(update: ViewUpdate) {
      let redraw = update.viewportChanged || syntaxTree(update.startState) !== syntaxTree(update.state)
      if (update.docChanged) {
        this.changed = new Set()
        this.outline = undefined
        this.badge.hidden = true
        this.scheduleChanges()
        redraw = true
      }
      for (const transaction of update.transactions) {
        for (const effect of transaction.effects) {
          if (effect.is(changedLinesEffect)) { this.changed = effect.value; redraw = true }
        }
      }
      if (redraw) {
        this.decorations = viewportGuides(this.view, this.changed)
        this.scheduleScope()
      }
    }

    destroy() {
      clearTimeout(this.changeTimer)
      clearTimeout(this.scopeTimer)
      this.view.scrollDOM.removeEventListener('scroll', this.onScroll)
      this.badge.remove()
    }
  }, { decorations: plugin => plugin.decorations })
}
