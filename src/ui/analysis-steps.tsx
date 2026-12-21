import { createContext, useContext, useEffect, useState } from "react"
import { atom } from "nanostores"
import { useStore } from "@nanostores/react"
import { CodeEditingContext } from "./code-editing-context.js"
import { matchesScript, type CodeEditorStore, type EditorScope } from "./state/code-editor.js"
import type { ResponseOf } from "../protocol/index.js"
import type { FileContent } from "./files.js"
import { Button } from "./primitives.js"
import { t, tf } from "./i18n/index.js"
import { 代码文件图标 } from "./icons.js"

export interface AnalysisSession {
  scope: EditorScope
  store: CodeEditorStore
  cells?: readonly import("../protocol/notebook-cells.js").Cell[]
  steps: readonly AnalysisStep[]
  active: () => boolean
  read: (path: string) => Promise<FileContent>
  refresh: () => Promise<readonly AnalysisStep[]>
  interpret: (execution: string) => Promise<void>
}
export const AnalysisContext = createContext<AnalysisSession | undefined>(undefined)
export type AnalysisStep = NonNullable<ResponseOf<"listArtifacts">["analysisSteps"]>[number]

// Transient only. The authoritative reading is tied to an execution by the host.
export const $readings = atom<Record<string,{pending?:boolean; error?:string}>>({})
export async function interpretResult(api: AnalysisSession, step:AnalysisStep) {
  const id=step.execution
  if (!step.canInterpret || step.stale || step.failed || !api.active() || $readings.get()[id]?.pending) return
  $readings.set({...$readings.get(),[id]:{pending:true}})
  let error:string|undefined
  try { await api.interpret(id) }
  catch(e) { error=e instanceof Error ? e.message : String(e) }
  const jobs={...$readings.get()}
  if(error) jobs[id]={error}
  else delete jobs[id]
  $readings.set(jobs)
}

export function Reading({step,links,inReport=false}:{step:AnalysisStep;links:AnalysisSession;inReport?:boolean}) {
  const job=useStore($readings)[step.execution]
  const docs=useStore(links.store.$documents)
  const api=links
  if(!api || step.failed) return null
  if(!step.script) return null
  const dirty=Object.values(docs).some(d=>d.scope.key===links.scope.key && matchesScript(d,step.script) &&
    (d.text!==d.savedText || d.version!==step.version || d.running))
  if(step.stale || dirty) return <p className="ce-summary">{t("重跑后更新解读")}</p>
  if(!step.reading) return step.canInterpret ? <div className="ce-bar">
    <Button size="sm" variant="ghost" disabled={job?.pending || (inReport && !api.active())} onClick={()=>void interpretResult(api,step)}
      title={t("使用当前模型解读本次统计输出")}>
      {job?.pending ? t("正在解读…") : job?.error ? t("重新解读") : inReport ? t("用 AI 解读本步") : t("解读结果")}
    </Button>
    {job?.error && <span role="alert" className="ce-error">{job.error}</span>}
  </div> : null
  return <SavedReading step={step}/>
}

export function SavedReading({step}:{step:AnalysisStep}) {
  if (!step.reading || step.stale || step.failed) return null
  const {model,interpretation,conclusion,limitations}=step.reading

  return <div className="ce-reading">
    <div className="ce-byline">{model}<span>{tf("第 {0} 次执行",step.attempts)}</span></div>
    <p><strong>{t("结果解读")}</strong>{interpretation}</p>
    <p><strong>{t("主要结论")}</strong>{conclusion}</p>
    <p><strong>{t("局限性")}</strong>{limitations}</p>
  </div>
}


// A saved script started in the editor has no tool call. Keep its first
// notebook run as the anchor even when a later execution replaces the result.
export function AnalysisRows(anchor: {tools: Set<string>} | {run: string}) {
  const api = useContext(AnalysisContext)
  const editing = useContext(CodeEditingContext)
  if (!api || !editing) return null
  return <>{api.steps.map(step => {
    const { script, tool } = step
    if ("tools" in anchor ? !tool || !anchor.tools.has(tool) : tool || step.run !== anchor.run) return null
    const latest = "tools" in anchor && step.latestTool && anchor.tools.has(step.latestTool) ? step.latestTool : tool
    const cell = !script && latest ? api.cells?.find(row => row.id === latest) : undefined
    if (!script && (!cell?.languageKnown || !cell.code || cell.orphan || cell.status === "running")) return null
    const open = () => {
      if (script) editing.openFile(script)
      else if (cell?.language) editing.openCode({source:"cell:"+cell.id, code:cell.code, language:cell.language})
    }
    return <section className="conversation-script" data-cell-id={cell?.id} key={step.execution}>
      <Button className="conversation-script-head" variant="ghost" onClick={open}>
        <代码文件图标/><strong>{script?.split("/").pop() ?? step.title}</strong>
        <span>{step.stale ? t("待更新") : step.failed ? t("运行失败") : t("已运行")}</span><span>{t("打开脚本")}</span>
      </Button>
      <p className="ce-summary">{step.summary}</p>
      <Reading step={step} links={api}/>
    </section>
  })}</>
}
export function StepOutputs({step,links}:{step:AnalysisStep;links:AnalysisSession}) {
  const read=links.read
  const [files,setFiles]=useState<FileContent[]>([])
  useEffect(()=>{
    let live=true
    setFiles([])
    const paths=step.outputs.filter(p=>/\.(csv|tsv|png|jpe?g|svg|webp)$/i.test(p)).slice(0,3)
    void Promise.all(paths.map(p=>read(p).catch(()=>undefined))).then(list=>{
      if(live)setFiles(list.filter((v):v is FileContent=>!!v))
    })
    return ()=>{live=false}
  },[step.execution,read])
  if (!files.some(f=>f.kind==="table" || f.kind==="image")) return <p>{step.summary}</p>
  return <>{files.map((f,i)=>f.kind==="image" ? <img key={i} src={"data:"+f.mediaType+";base64,"+f.base64} alt={step.title}/> :
    f.kind==="table" ? <div key={i} className="table-scroll"><table className="data-table">
      <thead><tr>{f.table.columns.map((c,j)=><th key={j}>{c.name}</th>)}</tr></thead>
      <tbody>{f.table.rows.slice(0,8).map((row,k)=><tr key={k}>{row.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody>
    </table>{(f.table.rows.length>8||f.table.truncated) && <p className="hint">{t("仅展示部分数据")}</p>}</div> : null)}</>
}

export function affectedSteps(step:AnalysisStep, steps:readonly AnalysisStep[]) {
  const affected = new Set([step.execution])
  return steps.filter(next => {
    if (!next.stale || !next.dependencies.some(id => affected.has(id))) return false
    affected.add(next.execution)
    return true
  })
}

export async function updateDependencies(api: AnalysisSession, pending: readonly AnalysisStep[]) {
  const {store,scope} = api
  const changed = () => Error(t("下游脚本已修改，请先核对并单独运行"))
  const incomplete = () => Error(t("步骤未完成，已停止后续更新"))
  const checkActive = () => { if (!api.active()) throw Error(t("请在当前对话空闲时操作")) }
  checkActive()
  let steps = await api.refresh()
  for (const next of pending) {
    checkActive()
    const current = steps.find(s => s.execution === next.execution)
    if (!current || !next.script || !next.version || current.script !== next.script || current.version !== next.version) throw changed()
    // A rerun can restore the exact original bytes and make later results current again.
    if (!current.stale) continue
    if (current.dependencies.some(id => !steps.some(s => s.execution === id && !s.stale && !s.failed))) throw incomplete()
    const id = await store.openFile(scope, next.script, undefined, false)
    const doc = store.$documents.get()[id]
    if (!doc || doc.version !== next.version || doc.text !== doc.savedText || doc.running || doc.saving ||
        (await store.readDisk(id)).version !== next.version || store.$documents.get()[id] !== doc) throw changed()
    checkActive()
    await store.run(id)
    checkActive()
    steps = await api.refresh()
    const updated = steps.find(s => s.script === next.script)
    if (!updated || updated.execution === next.execution || updated.failed || updated.stale) throw incomplete()
    void interpretResult(api, updated)
  }
}

export function Dependencies({step, api, disabled}: {step: AnalysisStep; api: AnalysisSession; disabled: boolean}) {
  const [running, setRunning] = useState(false)
  const [error, setError] = useState("")
  const pending = affectedSteps(step, api.steps)
  if (!pending.length && !error && !running) return null
  return <div className="ce-deps">
    {pending.length > 0 && <>
      <strong>{t("待更新")}</strong>
      {pending.map(s => <div key={s.execution}>{s.script ?? s.title}</div>)}
      <Button size="sm" disabled={disabled || running || pending.some(s => !s.script || !s.version)}
        onClick={async () => {
          setRunning(true)
          setError("")
          try { await updateDependencies(api, pending) }
          catch (e) { setError(e instanceof Error ? e.message : String(e)) }
          finally { setRunning(false) }
        }}>{running ? t("正在更新步骤…") : t("更新受影响的步骤")}</Button>
    </>}
    {error && <p role="alert">{error}</p>}
  </div>
}
