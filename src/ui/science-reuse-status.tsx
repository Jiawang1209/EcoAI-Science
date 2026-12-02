import {useStore} from '@nanostores/react'
import type {TeamSnapshot} from '../protocol/index.js'
import {t,tf,$lang} from './i18n/index.js'
export function ScienceReuseStatus({batch:b}:{batch?:TeamSnapshot['scienceBatch']}){
 useStore($lang)
 if(!b?.items.some(item=>item.reuse))return null
 const reused=b.items.filter(item=>item.reuse?.mode==='reused').length
 return <section className="science-acceptance-status science-reuse-status" aria-label={t("本次复用与重跑")}>
  <p><strong>{tf("本次：复用 {0} 项，重跑 {1} 项",reused,b.total-reused)}</strong></p>
  <p className="hint">{t("复用项沿用已核验的历史文件与审阅；本次未重新分析，不计入新调用或用量。")}</p>
  <ul>{b.items.map(item=><li key={item.id} data-mode={item.reuse?.mode??'rerun'}>
   <strong>{tf("{0}：{1}",item.label,item.reuse?.mode==='reused'?t("复用历史结果"):t("重新执行"))}</strong>
   <p data-authored={item.reuse?.reason?"1":undefined}>{item.reuse?.reason??t("未指定复用来源")}</p>
   {item.reuse?.source?<details><summary>{t("来源与保留的产物")}</summary><code>{item.reuse.source.teamId}</code>{' · '}{tf("版本 {0} · 项 {1}",item.reuse.source.stateRevision,item.reuse.source.itemId)}<ul>{item.outputs?.map(path=><li key={path}><code>{path}</code></li>)}</ul></details>:null}
  </li>)}</ul>
 </section>
}
