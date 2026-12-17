import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { ScriptSymbol } from './script-outline.js'
import { Button } from './primitives.js'
import { t, tf } from './i18n/index.js'

export type FindProjectScripts = (query: string) => Promise<{ paths: string[]; incomplete: boolean }>

function NavigationPanel({ label, close, children }: { label: string; close: () => void; children: ReactNode }) {
  return <section className="code-script-commands" aria-label={label} onKeyDown={event => {
    if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
      event.stopPropagation()
      close()
    }
  }}>
    <div className="code-script-command-query"><strong>{label}</strong><Button size="sm" variant="ghost" onClick={close}>{t('取消')}</Button></div>
    {children}
  </section>
}

export function EditorScriptOutline({ symbols, close, jump }: {
  symbols: readonly ScriptSymbol[]; close: () => void; jump: (line: number) => void
}) {
  const first = useRef<HTMLDivElement>(null)
  useEffect(() => { first.current?.querySelector('button')?.focus() }, [])
  return <NavigationPanel label={t('脚本符号列表')} close={close}>
    <div className="code-script-command-options" ref={first}>
      {symbols.map((symbol, index) => <Button key={index} size="sm" variant="ghost" onClick={() => jump(symbol.line)}>
        {symbol.name} · L{symbol.line}
      </Button>)}
    </div>
    {!symbols.length ? <p>{t('当前草稿没有可定位的符号')}</p> : null}
  </NavigationPanel>
}

export function EditorProjectScripts({ find, open, close }: {
  find: FindProjectScripts; open: (path: string) => Promise<void>; close: () => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const generation = useRef(0)
  const [query, setQuery] = useState('')
  const [result, setResult] = useState<Awaited<ReturnType<FindProjectScripts>>>()
  const [pending, setPending] = useState(false)
  const [problem, setProblem] = useState('')
  useEffect(() => { input.current?.focus(); return () => { generation.current++ } }, [])
  const search = async () => {
    if (!query.trim()) return
    const id = ++generation.current
    setPending(true); setProblem(''); setResult(undefined)
    try {
      const result = await find(query.trim())
      if (id === generation.current) setResult(result)
    } catch (error) {
      if (id === generation.current) setProblem(error instanceof Error ? error.message : String(error))
    } finally {
      if (id === generation.current) setPending(false)
    }
  }
  return <NavigationPanel label={t('项目脚本搜索')} close={close}>
    <form className="code-script-command-query" onSubmit={event => { event.preventDefault(); void search() }}>
      <input ref={input} className="control" aria-label={t('查找项目脚本名')} value={query} maxLength={256} onChange={event => {
        generation.current++
        setQuery(event.target.value); setResult(undefined); setProblem(''); setPending(false)
      }} />
      <Button size="sm" variant="ghost" type="submit" disabled={pending || !query.trim()}>{t('搜索')}</Button>
    </form>
    {problem ? <p className="field-error" role="alert">{problem}</p> : null}
    {result ? <div className="code-script-command-options">
      {result.paths.map(path => <Button key={path} size="sm" variant="ghost" onClick={() => void open(path).catch(error =>
        setProblem(error instanceof Error ? error.message : String(error)))}>{path}</Button>)}
      {!result.paths.length ? <p>{tf('未找到名为 {0} 的脚本', query.trim())}</p> : null}
      {result.incomplete ? <p>{t('搜索未覆盖全部文件，可进入目录继续查找。')}</p> : null}
    </div> : null}
  </NavigationPanel>
}
