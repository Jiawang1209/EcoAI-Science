import {useStore} from '@nanostores/react'
import type {TaskReceipt} from '../protocol/task-contract.js'
import type {TaskTraceSummary} from '../protocol/task-trace.js'
import {t,tf,$lang} from './i18n/index.js'
/** Immutable settlement facts. Displaying a receipt never reruns a check. */
export function TaskReceiptView({receipt,trace}:{receipt?:TaskReceipt|undefined;trace?:TaskTraceSummary|undefined}){
 useStore($lang)
 const state=receipt?.state
 const label=state==='accepted'?t("宿主验收通过"):state==='blocked'?t("宿主验收阻塞"):state==='invalid'?t("回执无效"):t("尚无宿主验收回执")
 const files=receipt?.versions?[...receipt.versions.inputs,...receipt.versions.outputs]:[]
 return <section className="task-receipt" aria-label={t("宿主验收")} data-acceptance={state??'unknown'}>
  <p><strong>{label}</strong></p>
  {receipt?<><p data-authored="1">{receipt.summary}</p>{receipt.reason?<p data-authored="1">{receipt.reason}</p>:null}
   <p className="hint">{t("历史结算记录；当前文件可能已变化，格式和工具检查不等于科学正确。")}</p>
   {receipt.acceptance?<ul>{receipt.acceptance.checks.map(check=><li key={check.id} data-authored="1"><code>{check.id}</code> · {check.state==='passed'?t("检查通过"):check.state==='blocked'?t("检查阻塞"):t("未配置检查")}{check.expected!==undefined?` · ${check.expected}`:''}{check.actual!==undefined?` → ${check.actual}`:''}{check.reason?` · ${check.reason}`:''}</li>)}</ul>:<p className="hint">{t("未执行宿主科学检查")}</p>}
   {receipt.deliverables.length?<ul>{receipt.deliverables.map(file=><li key={file.path}><code data-authored="1">{file.path}</code> · {file.state==='observed'?t("已观察到写入"):file.state==='exists'?t("文件存在"):file.state==='missing'?t("文件缺失"):t("文件状态未知")}</li>)}</ul>:null}
   {files.length?<details><summary>{tf("内容版本：{0} 个文件",files.length)}</summary>{files.map((file,i)=><div key={`${i}:${file.path}`}><code data-authored="1">{file.path}</code><p>{tf("验收版本 · {0} 字节",file.bytes)}</p><code className="task-version-hash" data-authored="1">{file.sha256}</code></div>)}</details>:null}
  </>:null}
  {trace?<details><summary>{tf("实际工具记录：{0} 条；省略 {1} 条",trace.records.length,trace.omitted)}</summary><ul>{trace.records.map((record,i)=><li key={`${i}:${record.toolCallId}`} data-authored="1"><code>{record.name} · {record.toolCallId}</code> · {record.status} · {record.execution}{record.path?` · ${record.path}`:''}</li>)}</ul></details>:null}
 </section>
}
