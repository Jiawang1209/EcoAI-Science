import type { SelectionCommands } from "./code-selection-actions.js"
import { isolateHistory, redo, redoDepth, selectAll, undo, undoDepth } from '@codemirror/commands'
import { openSearchPanel } from '@codemirror/search'
import { EditorSelection, Text, type EditorState } from '@codemirror/state'
import type { EditorView } from '@codemirror/view'
import { useState, type ReactNode, type RefObject } from 'react'
import { t } from './i18n/index.js'
import { Button } from './primitives.js'
import { SessionMenu } from './session-menu-items.js'

interface ScriptMenu {
  view: EditorView
  state: EditorState
  left: number
  top: number
}

export function EditorScriptContextMenu({ editor, ask, generate, commands, report, children }: {
  editor: RefObject<EditorView | null>
  commands?: SelectionCommands | undefined
  ask?: (() => void) | undefined
  generate?: (() => void) | undefined
  report: (error: string) => void
  children: ReactNode
}) {
  const [menu, setMenu] = useState<ScriptMenu>()
  const mac = /Mac|iPad|iPhone/.test(navigator.platform)
  const shortcut = mac ? '⌘' : 'Ctrl+'
  const close = () => setMenu(undefined)
  const inEditor = (target: EventTarget) => target instanceof Node && editor.current?.contentDOM.contains(target)

  function open(point?: { x: number; y: number }) {
    const view = editor.current
    if (!view || view.composing) return
    view.focus()
    if (point) {
      const position = view.posAtCoords(point)
      if (position !== null && !view.state.selection.ranges.some(range => range.from <= position && position <= range.to)) {
        view.dispatch({ selection: EditorSelection.cursor(position) })
      }
    }
    const anchor = point ? undefined : view.coordsAtPos(view.state.selection.main.head)
    setMenu({ view, state: view.state, left: point?.x ?? anchor?.left ?? 0, top: point?.y ?? anchor?.bottom ?? 0 })
  }

  function renderMenu({ view, state, left, top }: ScriptMenu) {
    const { doc, selection, readOnly } = state
    const selected = selection.ranges.some(range => !range.empty)
    const single = selection.ranges.length === 1
    const live = () => editor.current === view && view.dom.isConnected && view.state.doc === doc &&
      view.state.selection.eq(selection) && !view.composing
    const focus = () => { if (editor.current === view && view.dom.isConnected) view.focus() }
    const replace = (value: string, userEvent: string) => {
      if (!live() || !view.hasFocus || view.state.readOnly) return
      view.dispatch({
        ...view.state.replaceSelection(Text.of(value.split(/\r\n?|\n/))),
        annotations: isolateHistory.of('full'), userEvent, scrollIntoView: true,
      })
    }
    const copy = async (cut: boolean) => {
      await navigator.clipboard.writeText(selection.ranges.map(range => state.sliceDoc(range.from, range.to)).join(state.lineBreak))
      if (cut) replace('', 'delete.cut')
    }
    const failed = () => { if (live()) report(t('无法访问剪贴板，请检查权限后重试')) }
    const item = (label: string, action: () => unknown, disabled = false, keys?: string) =>
      <Button size="sm" variant="ghost" role="menuitem" aria-label={label} disabled={disabled} onClick={() => {
        close()
        if (!live()) return
        focus()
        try { void Promise.resolve(action()).catch(failed) }
        catch { failed() }
      }}>{label}{keys ? <kbd aria-hidden="true">{keys}</kbd> : null}</Button>
    const assist = !readOnly && single ? selected ? ask : generate : undefined
    return <SessionMenu label={t('代码操作')} position={{ left, top }} onClose={close} restoreFocus={focus}>
      <div className="script-context-items">
        {selected && single && !readOnly && commands ? <>
          {item(t('改写选区'), commands.rewrite)}
          {item(t('解释代码'), commands.explain)}
          {item(t('优化选区'), commands.optimize)}
        </> : null}
        {assist ? <>
          {item(selected ? t('添加到对话') : t('在此生成代码'), assist, false, selected ? shortcut + 'L' : undefined)}
          <hr role="separator" />
        </> : null}
        {item(t('撤销'), () => undo(view), readOnly || !undoDepth(state), shortcut + 'Z')}
        {item(t('重做'), () => redo(view), readOnly || !redoDepth(state), mac ? '⌘⇧Z' : 'Ctrl+Y')}
        <hr role="separator" />
        {item(t('剪切'), () => copy(true), readOnly || !selected, shortcut + 'X')}
        {item(t('复制'), () => copy(false), !selected, shortcut + 'C')}
        {item(t('粘贴'), async () => {
          const value = await navigator.clipboard.readText()
          if (value) replace(value, 'input.paste')
        }, readOnly, shortcut + 'V')}
        {item(t('删除'), () => replace('', 'delete.selection'), readOnly || !selected)}
        <hr role="separator" />
        {item(t('查找替换'), () => openSearchPanel(view), false, shortcut + 'F')}
        {item(t('全选'), () => selectAll(view), !doc.length, shortcut + 'A')}
      </div>
    </SessionMenu>
  }

  return <div className="script-context-target" onMouseDownCapture={event => {
    if (!inEditor(event.target) || (event.button !== 2 && !(mac && event.button === 0 && event.ctrlKey))) return
    event.preventDefault()
    event.stopPropagation()
  }} onContextMenuCapture={event => {
    if (!inEditor(event.target)) return
    event.preventDefault()
    event.stopPropagation()
    open(event.clientX || event.clientY ? { x: event.clientX, y: event.clientY } : undefined)
  }} onKeyDownCapture={event => {
    const view = editor.current
    if (!inEditor(event.target) || !view || view.composing || event.nativeEvent.isComposing || event.defaultPrevented) return
    if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
      event.preventDefault()
      event.stopPropagation()
      open()
    } else if (ask && (mac ? event.metaKey : event.ctrlKey) && !event.altKey && !event.shiftKey &&
        event.key.toLowerCase() === 'l' && !view.state.readOnly &&
        view.state.selection.ranges.length === 1 && !view.state.selection.main.empty) {
      event.preventDefault()
      event.stopPropagation()
      if (!event.repeat) ask()
    }
  }}>{children}{menu && editor.current === menu.view ? renderMenu(menu) : null}</div>
}
