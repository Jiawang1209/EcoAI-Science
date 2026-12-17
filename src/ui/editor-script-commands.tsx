import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Button } from './primitives.js'
import { t } from './i18n/index.js'

export type ScriptCommand = { id: string; label: string; run: () => void }

export function EditorScriptCommands({ commands, close }: {
  commands: readonly ScriptCommand[]
  close: () => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const menu = useId()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const needle = query.trim().toLocaleLowerCase()
  const matches = commands.filter(command => command.label.toLocaleLowerCase().includes(needle))
  const active = Math.min(selected, matches.length - 1)
  const current = matches[active]
  useEffect(() => { input.current?.focus() }, [])
  useEffect(() => {
    if (active >= 0) document.getElementById(menu + '-' + active)?.scrollIntoView?.({ block: 'nearest' })
  }, [active, menu])
  const run = (command: ScriptCommand) => { close(); command.run() }
  const keys = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
    } else if (event.target === input.current && (event.key === 'ArrowDown' || event.key === 'ArrowUp') && matches.length) {
      event.preventDefault()
      setSelected((active + matches.length + (event.key === 'ArrowDown' ? 1 : -1)) % matches.length)
    } else if (event.target === input.current && event.key === 'Enter' && current) {
      event.preventDefault()
      run(current)
    }
  }
  return <section className="code-script-commands" aria-label={t('脚本操作面板')} onKeyDown={keys}>
    <div className="code-script-command-query">
      <input ref={input} type="text" className="control" autoComplete="off" role="combobox"
        aria-expanded="true" aria-controls={menu} aria-autocomplete="list"
        aria-activedescendant={current ? menu + '-' + active : undefined}
        aria-label={t('筛选编辑命令')} placeholder={t('筛选编辑命令')} value={query}
        onChange={event => { setQuery(event.target.value); setSelected(0) }} />
      <Button size="sm" variant="ghost" onClick={close}>{t('取消')}</Button>
    </div>
    <div className="code-script-command-options" role="listbox" id={menu} aria-label={t('匹配的编辑命令')}>
      {matches.map((command, index) => <Button key={command.id} id={menu + '-' + index} size="sm" variant="ghost"
        role="option" aria-selected={active === index} onClick={() => run(command)}>{command.label}</Button>)}
    </div>
    {!matches.length ? <p role="status">{t('没有匹配的编辑命令')}</p> : null}
  </section>
}
