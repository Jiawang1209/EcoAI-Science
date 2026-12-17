import { useState } from 'react'
import { z } from 'zod'
import { 请求内核语言 } from '../files/mentions.js'
import { ProjectResearchRuleSchema, isOrdinaryResearchMessage, projectResearchLimits, type ProjectResearchRule } from '../protocol/project-research-context.js'
import { t } from './i18n/index.js'
import { EN } from './i18n/en.js'
import { Button } from './primitives.js'
import type { ResearchWorkspace } from './project-research.js'

const SavedRulesSchema = z.array(ProjectResearchRuleSchema.extend({ auto: z.boolean() })).max(projectResearchLimits.count)
type SavedRule = z.infer<typeof SavedRulesSchema>[number]
const ruleKey = (scope: ResearchWorkspace) => 'ecoai.research.rules.v1.' + scope.key
const emptyRule: SavedRule = { text: '', source: '', auto: false }

function decodeRules(serialized: string | null): SavedRule[] {
  if (!serialized || serialized.length > 16_000) return []
  try { return SavedRulesSchema.parse(JSON.parse(serialized)) }
  catch { return [] }
}

function readRules(scope: ResearchWorkspace) {
  try {
    const serialized = localStorage.getItem(ruleKey(scope))
    return { serialized, rules: decodeRules(serialized), available: true }
  } catch {
    return { serialized: null, rules: [], available: false }
  }
}

export function enabledProjectRules(scope: ResearchWorkspace, text: string): ProjectResearchRule[] | undefined {
  const noteHeading = '历史分析记录，供当前工作区核对。'
  if (!isOrdinaryResearchMessage(text) || 请求内核语言(text).length ||
    text.includes(noteHeading) || text.includes(EN[noteHeading]!)) return
  const rules = readRules(scope).rules.filter(rule => rule.auto).map(({ text, source }) => ({ text, source }))
  if (rules.length) return rules
}

export function ProjectResearchRules({ scope }: { scope: ResearchWorkspace }) {
  const [saved, setSaved] = useState(() => readRules(scope))
  const [editing, setEditing] = useState<number | undefined>()
  const [draft, setDraft] = useState<SavedRule>(emptyRule)
  const [notice, setNotice] = useState<string>()
  const { rules } = saved

  const edit = (index: number) => {
    setDraft(rules[index] ?? emptyRule)
    setEditing(index)
    setNotice(undefined)
  }
  const save = (next: SavedRule[]) => {
    try {
      if (!saved.available) throw new Error('Storage is unavailable')
      if (localStorage.getItem(ruleKey(scope)) !== saved.serialized) {
        setNotice(t('研究规则已在其他窗口修改，请重新打开笔记'))
        return
      }
      const validated = SavedRulesSchema.parse(next)
      const serialized = JSON.stringify(validated)
      localStorage.setItem(ruleKey(scope), serialized)
      setSaved({ serialized, rules: validated, available: true })
      setEditing(undefined)
      setNotice(undefined)
    } catch {
      setNotice(t('无法写入本机存储'))
    }
  }
  const submit = () => {
    if (editing === undefined || !draft.text.trim()) return
    const updated = rules.slice()
    updated[editing] = draft
    save(updated)
  }

  return <section className="project-research-rules">
    <p className="hint">{t('记录本项目的分组、单位和分析口径。逐条决定是否随主对话发送。')}</p>
    {editing === undefined ? <>
      {rules.length ? <ul>
        {rules.map((rule, index) => <li key={index}>
          <div className="project-research-rule-text">{rule.text}</div>
          {rule.source ? <div className="hint">{rule.source}</div> : null}
          <div className="hint">{rule.auto ? t('主对话自动附带') : t('仅在本机保留')}</div>
          <div className="project-research-actions">
            <Button variant="ghost" size="sm" onClick={() => edit(index)}>{t('编辑此研究规则')}</Button>
            <Button variant="ghost" size="sm" onClick={() => save(rules.filter((_, i) => i !== index))}>{t('移除此研究规则')}</Button>
          </div>
        </li>)}
      </ul> : null}
      <Button size="sm" disabled={rules.length >= projectResearchLimits.count}
        onClick={() => edit(rules.length)}>{t('新增研究规则')}</Button>
    </> : <>
      <label className="project-research-rule-field">
        {t('分组、单位或分析约定')}
        <textarea className="control" rows={3} maxLength={projectResearchLimits.text} value={draft.text}
          onChange={event => setDraft({ ...draft, text: event.currentTarget.value })} />
      </label>
      <label className="project-research-rule-field">
        {t('规则来源（可选）')}
        <input className="control" maxLength={projectResearchLimits.source} value={draft.source}
          onChange={event => setDraft({ ...draft, source: event.currentTarget.value })} />
      </label>
      <label className="project-research-actions">
        <input type="checkbox" checked={draft.auto} onChange={event => setDraft({ ...draft, auto: event.currentTarget.checked })} />
        {t('本项目主对话的普通消息自动附带此规则')}
      </label>
      <div className="project-research-actions">
        <Button variant="ghost" size="sm" onClick={() => { setEditing(undefined); setNotice(undefined) }}>{t('放弃规则更改')}</Button>
        <Button variant="primary" size="sm" disabled={!draft.text.trim()} onClick={submit}>{t('保存此研究规则')}</Button>
      </div>
    </>}
    {notice ? <p role="alert">{notice}</p> : null}
  </section>
}
