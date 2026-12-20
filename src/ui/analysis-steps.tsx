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

function Reading({step,links}:{step:AnalysisStep;links:AnalysisSession}) {
  const job=useStore($readings)[step.execution]
  const docs=useStore(links.store.$documents)
  const api=links
  if(!api || step.failed) return null
  if(!step.script) return null
  const dirty=Object.values(docs).some(d=>d.scope.key===links.scope.key && matchesScript(d,step.script) &&
    (d.text!==d.savedText || d.version!==step.version || d.running))
  if(step.stale || dirty) return <p className="ce-summary">{t("重跑后更新解读")}</p>
  if(!step.reading) return step.canInterpret ? <div className="ce-bar">
    <Button size="sm" variant="ghost" disabled={job?.pending} onClick={()=>void interpretResult(api,step)}
      title={t("使用当前模型解读本次统计输出")}>
      {job?.pending ? t("正在解读…") : job?.error ? t("重新解读") : t("解读结果")}
    </Button>
    {job?.error && <span role="alert" className="ce-error">{job.error}</span>}
  </div> : null
  const {model,interpretation,conclusion,limitations}=step.reading

  return <div className="ce-reading">
    <div className="ce-byline">{model}<span>{tf("第 {0} 次执行",step.attempts)}</span></div>
    <p><strong>{t("结果解读")}</strong>{interpretation}</p>
    <p><strong>{t("主要结论")}</strong>{conclusion}</p>
    <p><strong>{t("局限性")}</strong>{limitations}</p>
  </div>
}


export function AnalysisRows({tools}: {tools: Set<string>}) {
  const api = useContext(AnalysisContext)
  const editing = useContext(CodeEditingContext)
  if (!api || !editing) return null
  return <>{api.steps.map(step => {
    const { script, tool } = step
    if (!script || !tool || !tools.has(tool)) return null
    return <section className="conversation-script" key={step.execution}>
      <Button className="conversation-script-head" variant="ghost" onClick={() => editing.openFile(script)}>
        <代码文件图标/><strong>{script.split("/").pop()}</strong>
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
