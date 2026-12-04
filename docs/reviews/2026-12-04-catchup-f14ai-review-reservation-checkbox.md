# F14ai 审阅预留复选框

基线main `bccd8000`，分支`codex/review-reservation-checkbox`；固定参考DAWN `f8f0caab`，关联`6906b622`。待本地main验收。

## 结果与范围

预算面板通用input宽度100%原先也作用于真实审阅预留checkbox，导致宽/窄面板中checkbox占328.5/228.5px，标签落到下一行。现在补两条与固定参考一致的局部规则：预算checkbox为16×16、margin 0且不缩；包含checkbox的label并排、居中并留间距。数字输入、设置checkbox、预算保存/并发版本/审阅准入及协议均未改。

## 证据

外部目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14ai/`。

- 新实际Electron旧版7.38s得到有效几何红例：真实拖动预算坞到380/280px，三阶段checkbox宽328.5/228.5/228.5，文字在下面；没有注入CSS、renderer或backend。红例中标签点击、Space开关、保存maxRuns=3/reserveReviewRuns=true、公开getRunOverview、真正重开及暗色英文均成功，因此根因限定为布局，未假称预算保存故障。
- 两条CSS后三状态均16×16、文字在右侧且自然换行；已查看旧/新暗色英文截图。独立复核建议补强回归保护，新增12px尺寸下限和文字首行垂直相交断言，保留20px上限/横向关系；最终新增用例再次7.72s通过，两次正常退出、私有根删除。
- 相关7文件63项4.61s通过，涵盖UI预算、协议/版本、编排账本/总览、科研审阅预留及批准计划预算。完整相关4真实桌面25.36s通过（无跳过/重试）：新增UI与真正重开、两个实际Pi子任务准入/第三拒绝及账本重开、缺SDK缓存用量保留未知并拦下一轮、历时预算取消真实进程树且排空。完整组后新增用例补强断言单独复验，生产两条规则未变。
- 所有新增阶段实际getRunOverview的saved/restored limits一致、已准入0，原input文件保持且0模型请求；这里没有启动科研周期，不宣称已分配审阅席位。完整组6次Electron正常退出（含两次真正重开）、fixture/外层自有根删除，见regression-summary.json。
- 类型检查、完整Electron/CLI/UI构建、全库及暂存凭据扫描通过，保留既有chunk体积提示；独立只读复核无P0/P1/P2，确认局部规则与参考一致、未改数字input/设置checkbox或预算协议。最终376ade2b测试加强再次独立只读复核通过，宽高下限/上限、横向及垂直相交均核对，无src变动。

只使用私有profile/配置/DB/工作区及localhost确定性推理，正式App、Keychain和科研数据未作材料；实际macOS arm64，不宣称跨平台/真实供应商实测，无推送发布或安装替换。

## 后续

main复验后关闭本片；F14z脚本预览嵌套滚动条、子任务实时控制高度及其余完整样式/来源矩阵仍active，总goal未完成。
