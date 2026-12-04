# F14ae 模型观测与显式选择保护

状态：5次分步提交以`08d1da1f`合本地main并复验；合并树`f5cbc498`与分支`18ffdc62`一致。基线`8fcc2b81`，分支`codex/model-observation-fence`，固定参考DAWN `f8f0caab`，关联`8ffba22a`。

## 结果与实现

同模型重选原先不改变缓存对象，旧上下文观测仍能覆盖已确认模型；显式换模型后旧响应也会写全局用量。每会话显式选择现在递增generation（同值也递增）；被动writer仅在选择版本仍匹配时写模型，不递增选择代次，缺provider保留原服务。sync保留active owner门，失效时模型和全局用量都不写；App每会话context reader和Bot resync接同一writer，Bot仍检查slot generation/owner。保留本仓resync后刷新、provider加载围栏、默认服务策略和EcoAI身份，没有后端/协议更改，也未混入待修的产物刷新generation。

保护范围是模型缓存及sync全局用量。App的每会话读取仍把真实usage返回原本hook，不宣称它取消了所有局部仪表响应。新增/恢复会话、显式服务和模型选择仍走显式setter；当前src/ui调用点已逐一核对。

## 证据

外部目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14ae/`。

- 新7项UI合同旧3失败/4通过，涵盖同值重选、换模型、离开owner、另一owner、被动并行观测与缺provider；绿色含既有guard/context共43项通过。独立复核发现Bot旧入口仍把被动恢复当显式setter，补两项先2失败/9通过，修复后相关9文件69项通过（2.77s）。
- 两真实Electron旧版皆失败（8.14s），不是人工写UI状态：保存隔离App实际IPC handler原始getContextUsage响应，只延迟两个真实B快照；界面重选A后放行旧B，旧按钮变B而实际后端和HTTP请求仍A。另一例不打开概览，只读composer上下文，后台与HTTP为B而旧按钮仍A。真实输入文件保持。修复后两例通过（6.96s），显示与请求分别都为A、B；旧图/trace和三阶段JSON完整保留，已检查截图。
- 最终完整相关10项真实桌面通过（34.2s）：新2例、原上下文用量、同会话跨服务、模型分组、新任务默认偏好/真实重启、ACP转API偏好及Bot直接对话。`regression-summary.json`核对11次正常退出（含重开）、所有fixture/外层根删除。
- 首次完整组7通过/1失败保留`desktop-old-default-assumption`：旧跨服务脚本新增other服务后硬编码要求新任务DeepSeek，实际按既有策略正确选择other。脚本现在明确UI选择DeepSeek作为跨服务验收起点，后续同会话/真实HTTP/服务图标断言全保留，未回改默认策略。
- 类型、完整Electron/CLI/UI构建及凭据扫描通过，保留既有构建提示。Bot变更后的完整重建及类型再次通过；独立只读复核结果见最终补记。

只使用私有profile、配置、DB、Bot和工作区，推理只到localhost确定性服务，未使用正式App或Keychain。实际macOS arm64；没有科学计算或跨平台实测声明。未更新视觉快照，不推送、发布或替换安装版。

## 后续

main复验后关闭本片；F14af产物刷新旧响应围栏和F14z完整来源矩阵仍未完成，总goal保持active。

最终独立只读复核确认5个生产文件、Bot补充和跨服务夹具均无P0/P1/P2；明确保护范围不扩大到局部hook响应取消。生产修改及新增验收已分步提交，等待本地main验收。

main最终验收：9文件69项通过（2.57s），类型/完整重建/全库及暂存区凭据扫描通过；完整10真实桌面再次通过（31.6s）。main-summary确认5个源码指纹与已验收分支一致、11次正常退出、所有fixture及外层根删除。输入保持，旧观测/被动恢复的显示与实际HTTP路由再次一致。本片关闭、保留分支，下一独立项F14af产物刷新；总goal及完整矩阵仍active。
