import { closeCompletion } from '@codemirror/autocomplete'
import { isolateHistory } from '@codemirror/commands'
import { Facet, Prec, StateEffect, StateField, type Extension } from '@codemirror/state'
import { Decoration, EditorView, keymap, ViewPlugin, WidgetType, type ViewUpdate } from '@codemirror/view'
import {
  INLINE_PREFIX_LENGTH, INLINE_SUFFIX_LENGTH, type InlineCodeRequest, type InlineCodeRequestKey,
} from '../protocol/code-inline.js'
import { t } from './i18n/index.js'

export interface InlineCompletionPort {
  suggest: (input: InlineCodeRequest) => Promise<{ text: string }>
  cancel: (input: InlineCodeRequestKey) => Promise<unknown>
}

export type InlineCompletionStatus =
  | { kind: 'waiting' }
  | { kind: 'suggestion'; text: string }
  | { kind: 'error'; text: string }

interface InlineCompletionConfig {
  sessionId: string
  language: InlineCodeRequest['language']
  automatic: boolean
  port: InlineCompletionPort
  report: (status?: InlineCompletionStatus) => void
}

const settings = Facet.define<() => InlineCompletionConfig | undefined>()
const showSuggestion = StateEffect.define<string>()

class Suggestion extends WidgetType {
  constructor(readonly text: string) { super() }
  override eq(other: Suggestion) { return this.text === other.text }
  toDOM() {
    const span = document.createElement('span')
    span.className = 'cm-inline-ai-suggestion'
    span.setAttribute('aria-hidden', 'true')
    span.textContent = this.text
    return span
  }
}

const suggestion = StateField.define<string>({
  create: () => '',
  update(text, tr) {
    if (tr.docChanged || tr.selection) return ''
    return tr.effects.find(effect => effect.is(showSuggestion))?.value ?? text
  },
  provide: field => EditorView.decorations.compute([field, 'selection'], state => {
    const text = state.field(field)
    return text ? Decoration.set([
      Decoration.widget({ widget: new Suggestion(text), side: 1 }).range(state.selection.main.head),
    ]) : Decoration.none
  }),
})

const completion = ViewPlugin.fromClass(class {
  private timer: ReturnType<typeof setTimeout> | undefined
  private pending: { key: InlineCodeRequestKey; port: InlineCompletionPort } | undefined
  private closed = false

  constructor(readonly view: EditorView) {}

  private config() { return this.view.state.facet(settings)[0]?.() }

  private cancelPending() {
    clearTimeout(this.timer)
    this.timer = undefined
    const pending = this.pending
    this.pending = undefined
    if (pending) void pending.port.cancel(pending.key).catch(() => {})
  }

  cancel() {
    const handled = !!(this.pending || this.timer || this.view.state.field(suggestion))
    this.cancelPending()
    if (this.view.state.field(suggestion)) this.view.dispatch({ effects: showSuggestion.of('') })
    this.config()?.report()
    return handled
  }

  update(update: ViewUpdate) {
    if (!update.docChanged && !update.selectionSet && !(update.focusChanged && !this.view.hasFocus)) return
    this.cancelPending()
    const config = this.config()
    config?.report()
    if (update.focusChanged && !this.view.hasFocus && this.view.state.field(suggestion)) {
      queueMicrotask(() => {
        if (!this.closed && this.view.state.field(suggestion)) this.cancel()
      })
    }
    // Only actual typing can schedule an automatic request.
    if (config?.automatic && update.docChanged && this.view.hasFocus &&
      update.transactions.some(tr => tr.isUserEvent('input.type'))) {
      this.timer = setTimeout(() => void this.request(true), 900)
    }
  }

  destroy() {
    this.closed = true
    this.cancelPending()
  }

  async request(automatic = false) {
    const config = this.config()
    if (!config || (automatic && !config.automatic)) return
    const { view } = this
    if (!automatic) view.focus()
    const { doc, selection, readOnly } = view.state
    this.cancel()
    if (readOnly || view.composing || !view.hasFocus) return
    if (!selection.main.empty || selection.ranges.length !== 1) {
      if (!automatic) config.report({ kind: 'error', text: t('请将光标放在要补全的位置') })
      return
    }
    const position = selection.main.head
    const prefix = view.state.sliceDoc(Math.max(0, position - INLINE_PREFIX_LENGTH), position).slice(-INLINE_PREFIX_LENGTH)
    const suffix = view.state.sliceDoc(position, Math.min(doc.length, position + INLINE_SUFFIX_LENGTH)).slice(0, INLINE_SUFFIX_LENGTH)
    const key = { sessionId: config.sessionId, requestId: crypto.randomUUID() }
    const pending = { key, port: config.port }
    this.pending = pending
    const current = () => {
      const latest = this.config()
      return this.pending === pending && !this.closed && view.hasFocus && !view.composing &&
        doc === view.state.doc && selection.eq(view.state.selection) && latest?.sessionId === config.sessionId &&
        latest.language === config.language && (!automatic || latest.automatic)
    }
    config.report({ kind: 'waiting' })
    try {
      const { text } = await config.port.suggest({ ...key, language: config.language, prefix, suffix })
      if (!current()) return
      if (text) {
        closeCompletion(view)
        view.dispatch({ effects: showSuggestion.of(text) })
        config.report({ kind: 'suggestion', text })
      } else config.report(automatic ? undefined : { kind: 'error', text: t('没有新的行内建议') })
    } catch (error) {
      if (current()) config.report({ kind: 'error', text: error instanceof Error ? error.message : String(error) })
    } finally {
      if (this.pending === pending) this.pending = undefined
    }
  }
})

export function editorInlineCompletion(config: () => InlineCompletionConfig | undefined): Extension {
  return [
    settings.of(config), suggestion, completion,
    Prec.highest(EditorView.domEventHandlers({
      keydown(event, view) {
        // KeyboardEvent.code also recognizes Option+/ on layouts that produce ÷.
        if (event.code !== 'Slash' || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          event.isComposing || view.composing || !config()) return false
        if (!event.repeat) void view.plugin(completion)?.request()
        return true
      },
      compositionstart(_event, view) { view.plugin(completion)?.cancel() },
    })),
    Prec.highest(keymap.of([
      { key: 'Escape', run: view => view.plugin(completion)?.cancel() ?? false },
      { key: 'Tab', run: view => {
        const text = view.state.field(suggestion)
        if (!text || view.composing || view.state.readOnly || !config()) return false
        view.dispatch({
          ...view.state.replaceSelection(text), annotations: isolateHistory.of('full'),
          userEvent: 'input.complete', scrollIntoView: true,
        })
        return true
      } },
    ])),
  ]
}

export function requestInlineCompletion(view: EditorView) {
  void view.plugin(completion)?.request()
}
