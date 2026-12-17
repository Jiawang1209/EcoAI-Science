import { useEffect, useRef, useState } from 'react'
import { useStore } from '@nanostores/react'
import { EMPTY_EDITOR_TAB_LAYOUT, type CodeDocument, type CodeEditorStore, type EditorSplit } from './state/code-editor.js'
import { EditorScriptCommands, type ScriptCommand } from './editor-script-commands.js'
import { Button } from './primitives.js'
import { t, tf } from './i18n/index.js'

export const scriptTabName = (doc: CodeDocument, index: number) =>
  (doc.path ?? doc.draftPath)?.split(/[\\/]/).at(-1) ||
  (doc.executionSnapshot ? tf('执行快照 {0}', index + 1) : tf('未命名脚本 {0}', index + 1))

export function EditorScriptTabs({ doc, store, split, commands, commandsOpen, openCommands, closeCommands }: {
  doc: CodeDocument; store: CodeEditorStore
  split?: EditorSplit | undefined
  commands: readonly ScriptCommand[]; commandsOpen: boolean
  openCommands: () => void; closeCommands: () => void
}) {
  const scope = doc.scope.key
  const docs = useStore(store.$documents)
  const { pinned, hidden, order } = useStore(store.$tabLayouts)[scope] ?? EMPTY_EDITOR_TAB_LAYOUT
  const [manage, setManage] = useState(false)
  const drag = useRef<string | undefined>(undefined)
  const rail = useRef<HTMLDivElement>(null)

  useEffect(() => {
    store.updateTabLayout(scope, current => current.hidden.includes(doc.id) ?
      { ...current, hidden: current.hidden.filter(id => id !== doc.id) } : current)
    rail.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, [doc.id, scope, store])

  const local = Object.values(docs).filter(candidate => candidate.scope.key === scope)
  const names = new Map(local.map((candidate, index) => [candidate.id, scriptTabName(candidate, index)]))
  const rank = new Map(order.map((id, index) => [id, index]))
  const tabs = local.filter(candidate => candidate.id === doc.id || !hidden.includes(candidate.id))
    .sort((a, b) => Number(pinned.includes(b.id)) - Number(pinned.includes(a.id)) ||
      (rank.get(a.id) ?? order.length) - (rank.get(b.id) ?? order.length))
  const reopen = hidden.filter(id => docs[id]?.scope.key === scope && id !== doc.id)
  const current = tabs.findIndex(candidate => candidate.id === doc.id)
  const isPinned = pinned.includes(doc.id)
  const activate = (id: string) => store.activateDocument(scope, id)
  const canMove = (source: string, target: string | undefined) => !!target && target !== source &&
    tabs.some(candidate => candidate.id === source) && pinned.includes(source) === pinned.includes(target)
  const move = (source: string, target: string | undefined) => {
    if (!target || !canMove(source, target)) return
    const next = tabs.map(tab => tab.id)
    const at = next.indexOf(target)
    next.splice(next.indexOf(source), 1)
    next.splice(at, 0, source)
    store.updateTabLayout(scope, layout => ({ ...layout, order: next }))
  }
  const hide = () => {
    const other = tabs[current + 1] ?? tabs[current - 1]
    if (!other || doc.saving || doc.running || isPinned) return
    activate(other.id)
    store.updateTabLayout(scope, layout => ({
      ...layout, hidden: [...layout.hidden, doc.id],
      split: layout.split?.includes(doc.id) ? undefined : layout.split,
    }))
  }

  const create = () => {
    store.openSource(doc.scope, crypto.randomUUID(), '', doc.language)
    setManage(false)
  }
  const pin = () => store.updateTabLayout(scope, layout => ({
    ...layout, pinned: isPinned ? layout.pinned.filter(id => id !== doc.id) : [...layout.pinned, doc.id],
  }))
  const setSplit = (next?: EditorSplit) => store.updateTabLayout(scope, layout => ({ ...layout, split: next }))
  const setSide = (index: number, next: string) => {
    if (!split) return
    setSplit(next ? (index === 0 ? [next, split[1]] : [split[0], next]) : undefined)
    activate(next || split[index]!)
  }
  const tabOptions = (except: string) => tabs.filter(candidate => candidate.id !== except).map(candidate =>
    <option key={candidate.id} value={candidate.id}>{names.get(candidate.id)}{candidate.text !== candidate.savedText ? ' •' : ''}</option>)
  const canHide = tabs.length > 1 && !isPinned && !doc.running && !doc.saving
  const pinLabel = isPinned ? t('解除标签固定') : t('固定当前标签')
  const layoutCommands: ScriptCommand[] = [
    { id: 'new-draft', label: t('另建脚本草稿'), run: create },
    { id: 'pin-tab', label: pinLabel, run: pin },
    ...(canHide ? [{ id: 'hide-tab', label: t('收起当前标签'), run: hide }] : []),
    ...reopen.map(id => ({ id, label: tf('重开标签 {0}', names.get(id) ?? ''), run: () => activate(id) })),
  ]

  return <><section className="code-script-tabs" aria-label={t('脚本标签')}>
    {tabs.length > 1 ? <div className="code-script-tab-list" ref={rail}>
      {tabs.map(candidate => <Button key={candidate.id} size="sm" variant="ghost" className="code-script-tab"
        aria-pressed={candidate.id === doc.id} data-tooltip={candidate.path} draggable
        onDragStart={event => {
          drag.current = candidate.id
          event.dataTransfer.setData('text/plain', names.get(candidate.id)!)
          event.dataTransfer.effectAllowed = 'move'
        }}
        onDragEnd={() => { drag.current = undefined }}
        onDragOver={event => {
          if (drag.current && canMove(drag.current, candidate.id)) {
            event.preventDefault()
            event.dataTransfer.dropEffect = 'move'
          }
        }}
        onDrop={event => {
          if (!drag.current || !canMove(drag.current, candidate.id)) return
          event.preventDefault()
          move(drag.current, candidate.id)
          drag.current = undefined
        }}
        onClick={() => activate(candidate.id)}>
        {pinned.includes(candidate.id) ? <span className="code-script-tab-mark" aria-label={t('已固定标签')}>◆</span> : null}
        <span className="code-script-tab-name">{names.get(candidate.id)}</span>
        {candidate.text !== candidate.savedText ? <span className="code-script-tab-mark" aria-label={t('未保存修改')}>•</span> : null}
      </Button>)}
    </div> : null}
    <Button size="sm" variant="ghost" aria-expanded={commandsOpen} aria-keyshortcuts="Meta+Shift+P Control+Shift+P"
      onClick={commandsOpen ? closeCommands : openCommands}>{t('脚本命令')}</Button>
    <Button size="sm" variant="ghost" aria-expanded={manage} onClick={() => setManage(value => !value)}>{t('管理脚本标签')}</Button>
    {split ? <div className="code-script-split-picker">
      {split.map((id, index) => <label key={index} data-active={doc.id === id}>
        <span>{index ? t('右栏') : t('左栏')}</span>
        <select className="control" value={id} onChange={event => setSide(index, event.target.value)}>
          <option value="">{t('单栏编辑')}</option>
          {tabOptions(split[index === 0 ? 1 : 0])}
        </select>
      </label>)}
    </div> : tabs.length > 1 ? <label className="code-script-split-control">
      <span>{t('并排编辑')}</span>
      <select className="control" value="" onChange={event => {
        if (event.target.value) setSplit([doc.id, event.target.value])
      }}>
        <option value="">{t('单栏编辑')}</option>
        {tabOptions(doc.id)}
      </select>
    </label> : null}
    {manage ? <div className="code-script-tab-actions">
      <Button size="sm" variant="ghost" onClick={create}>{t('另建脚本草稿')}</Button>
      <Button size="sm" variant="ghost" onClick={pin}>{pinLabel}</Button>
      {tabs.length > 1 ? <>
        <Button size="sm" variant="ghost" disabled={!canMove(doc.id, tabs[current - 1]?.id)}
          onClick={() => move(doc.id, tabs[current - 1]?.id)}>{t('向前移动当前标签')}</Button>
        <Button size="sm" variant="ghost" disabled={!canMove(doc.id, tabs[current + 1]?.id)}
          onClick={() => move(doc.id, tabs[current + 1]?.id)}>{t('向后移动当前标签')}</Button>
        <Button size="sm" variant="ghost" disabled={!canHide} onClick={hide}>{t('收起当前标签')}</Button>
      </> : null}
      {reopen.map(id => <Button size="sm" variant="ghost" key={id} onClick={() => activate(id)}>
        {tf('重开标签 {0}', names.get(id) ?? '')}
      </Button>)}
    </div> : null}
  </section>
    {commandsOpen ? <EditorScriptCommands commands={[...commands, ...layoutCommands]} close={closeCommands} /> : null}
  </>
}
