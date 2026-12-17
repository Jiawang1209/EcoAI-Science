import { useEffect, useRef, useState, type ReactNode } from 'react'
import { MAX_SCRIPT_QUERY } from '../protocol/script-content-search.js'
import type { EditorScriptHit, EditorScriptResults } from './editor-script-search.js'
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

export function EditorProjectScripts({ find, findContent, open, close }: {
  find?: FindProjectScripts | undefined
  findContent: (query: string) => Promise<EditorScriptResults>
  open: (hit: EditorScriptHit, query?: string) => Promise<void>
  close: () => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const generation = useRef(0)
  const [query, setQuery] = useState('')
  const [content, setContent] = useState(!find)
  const [result, setResult] = useState<EditorScriptResults>()
  const [pending, setPending] = useState(false)
  const [problem, setProblem] = useState('')
  useEffect(() => { input.current?.focus(); return () => { generation.current++ } }, [])
  const reset = () => {
    generation.current++
    setResult(undefined); setProblem(''); setPending(false)
  }
  const search = async () => {
    const term = query.trim()
    if (!term) return
    const id = ++generation.current
    setPending(true); setProblem(''); setResult(undefined)
    try {
      const names = !content && find ? await find(term) : undefined
      const found = names ? {
        matches: names.paths.map(path => ({ path, line: 1, column: 0, snippet: '' })),
        incomplete: names.incomplete,
      } : await findContent(term)
      if (id === generation.current) setResult(found)
    } catch (error) {
      if (id === generation.current) setProblem(error instanceof Error ? error.message : String(error))
    } finally {
      if (id === generation.current) setPending(false)
    }
  }
  const visit = (hit: EditorScriptHit) => {
    setProblem('')
    void open(hit, content ? query.trim() : undefined).catch(error =>
      setProblem(error instanceof Error ? error.message : String(error)))
  }
  return <NavigationPanel label={t('项目脚本搜索')} close={close}>
    <form className="code-script-command-query" onSubmit={event => { event.preventDefault(); void search() }}>
      <input ref={input} className="control" aria-label={content ? t('查找脚本正文') : t('查找项目脚本名')} value={query}
        maxLength={content ? MAX_SCRIPT_QUERY : 256} onChange={event => { reset(); setQuery(event.target.value) }} />
      <Button size="sm" variant="ghost" type="submit" disabled={pending || !query.trim()}>{t('搜索')}</Button>
    </form>
    <label className="code-script-search-content">
      <input type="checkbox" checked={content} disabled={!find} onChange={event => { reset(); setContent(event.target.checked) }} />
      {t('查找正文')}
    </label>
    {pending ? <p role="status">{t('正在检索脚本')}</p> : null}
    {problem ? <p className="field-error" role="alert">{problem}</p> : null}
    {result ? <div className="code-script-command-options">
      {result.matches.map(hit => <Button key={JSON.stringify([hit.documentId ?? hit.path, hit.line, hit.column])}
        size="sm" variant="ghost" onClick={() => visit(hit)}>
        {content ? <span className="code-script-search-hit"><span>{hit.path} · L{hit.line}</span><code>{hit.snippet}</code></span> : hit.path}
      </Button>)}
      {!result.matches.length ? <p>{content ? t('没有匹配的脚本正文') : tf('未找到名为 {0} 的脚本', query.trim())}</p> : null}
      {result.incomplete ? <p>{t('只显示部分匹配，部分脚本可能已跳过')}</p> : null}
    </div> : null}
  </NavigationPanel>
}
