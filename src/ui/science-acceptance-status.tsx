import {useStore} from '@nanostores/react'
import type {TeamSnapshot} from '../protocol/index.js'
import {t,tf,$lang} from './i18n/index.js'
function checkLabel(id:string):string {
 const labels:Record<string,string>={
  "numeric.mean":t("均值核验"),
  "numeric.sum":t("合计核验"),
  "numeric.min":t("最小值核验"),
  "numeric.max":t("最大值核验"),
  "numeric.unit":t("单位核验"),
  "numeric.sample-count":t("样本量核验"),
  "script.nonempty":t("分析脚本"),
  "report.nonempty":t("结果报告"),
  "result.sample-count":t("结果样本量"),
  "result.unit":t("结果单位"),
  "figure.dimensions":t("图表尺寸"),
  "figure.inert":t("静态图表检查"),
  "report.citation":t("文献出处"),
  "report.page":t("页码"),
  "report.target":t("目标图"),
  "host.read-or-parse":t("文件读取与解析"),
  "numeric":t("数值核验"),
  "environment.bound":t("执行依赖与复用证明"),
  "environment.stable":t("运行环境一致性"),
  "result.declared-sample-count":t("文件与回执样本量"),
  "result.declared-n":t("文件与回执样本量"),
 }
 if(labels[id])return labels[id]!
 if(id.startsWith('numeric.declared-'))return tf("回执指标：{0}",labels['numeric.'+id.slice('numeric.declared-'.length)]??id)
 if(id.startsWith('result.declared-metric.'))return tf("文件与回执指标 {0}",id.slice('result.declared-metric.'.length))
 if(id.startsWith('result.finite.'))return tf("有限数值 {0}",id.slice('result.finite.'.length))
 return tf("验收规则 {0}",id)
}
export function ScienceAcceptanceStatus({tasks}:{tasks:TeamSnapshot['tasks']}){
 useStore($lang)
 const rows=tasks.flatMap(task=>task.receipt?.acceptance?[{task,receipt:task.receipt.acceptance}]:[])
 if(!rows.length)return null
 const passed=rows.filter(row=>row.receipt.state==='passed').length
 return <section className="science-acceptance-status" aria-label={t("宿主验收")}>
  <p className="hint">{tf("宿主验收：{0} 项通过，{1} 项受阻 · 程序检查不代替科学审查",passed,rows.length-passed)}</p>
  {rows.map(({task,receipt})=><details key={task.id} open={receipt.state==='blocked'} className="science-acceptance-item" data-state={receipt.state}>
   <summary><strong data-authored="1">{task.subject}</strong>{task.reusedFrom?<> · {t("历史证明（本次未执行）")}</>:null}{' · '}{receipt.state==='passed'?t("规则通过"):t("规则受阻")}{receipt.numericChecked?<> · {t("已核验数值")}</>:receipt.checks.some(check=>check.id==='numeric'&&check.state==='not_configured')?<> · {t("数值核验未配置")}</>:null}</summary>
   <ul>{receipt.checks.filter(check=>receipt.state==='passed'||check.state!=='passed').map(check=><li key={check.id} data-check={check.id}>{tf("{0}：{1}",checkLabel(check.id),check.state==='passed'?t("检查通过"):check.state==='not_configured'?t("未配置检查"):t("受阻"))}{check.expected!==undefined&&check.actual!==undefined?<>; {tf("期望 {0}，实际 {1}",check.expected,check.actual)}</>:check.expected!==undefined?<>; {tf("期望 {0}",check.expected)}</>:check.actual!==undefined?<>; {tf("实际 {0}",check.actual)}</>:null}{check.reason?<span data-authored="1">; {check.reason}</span>:null}</li>)}</ul>
   <details><summary>{t("核对过的内容版本")}</summary><ul>{receipt.files.map(file=><li key={file.path}><code data-authored="1">{file.path}</code> · <code>{file.sha256}</code> · {tf("{0} 字节",file.bytes)}</li>)}</ul></details>
   <p className="hint">{tf("规则版本 {0} · 已核对 {1} 个文件的内容版本",receipt.ruleVersion,receipt.files.length)}</p>
  </details>)}
 </section>
}
