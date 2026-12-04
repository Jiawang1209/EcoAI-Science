# F14ac Bot团队科研总览

状态：6次分步提交以`0cbd446e`合本地main并复验；合并树`7562976d`与分支`2be00d3b`一致。基线`5777d90d`，独立分支`codex/bot-science-overview`，固定参考DAWN `f8f0caab`。

## 问题与实现

Bot团队对话的总览缺少科研流程、复用判断及宿主验收。普通团队面板虽已有这些组件，但它的默认折叠入口和单任务详情不能代替Bot总览。生产仅六行：引入并渲染现有SciencePipelineStatus、ScienceReuseStatus、ScienceAcceptanceStatus，统一使用当前team的pipeline、scienceBatch和tasks。原captainSessionId/owner和roomKey隔离、普通文本团队空展示保持，无新执行接口或协议。

## 验收证据

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14ac/`。

- 基线4个UI文件10项通过。新增组件测试旧版8失败/5通过；覆盖中断/完成/受阻、路线pending/conflict限定、复用来源和历史用量排除、宿主实际值/SHA、普通team及owner切换。第一次绿色检查有两处Testing Library精确文本匹配不适用于混合DOM文本，改为对明确summary/details的textContent检查，未改预期内容。最终UI及mock共5文件30项通过（1.82s）。
- 测试夹具可选Bot执行：每个父回合先真实bot_list，按明确职责选唯一、非空、互异ID，以tool_call_id取对应回包；不按数组位置兜底、不预造团队状态。默认五模式及数值规则边界有5个控制，新Bot合同先6失败/5通过后11项通过。沿用真实阶段read/write/bash/submit提供器；增量重跑取宿主源teamId/stateRevision/route。同一组Bot及配置贯穿两批。
- 实际Electron先失败10.93s：公开createBot创建3个Bot，经bot_list、路线和批量公开工具、Pi/Python及真实文件得到A验收完成/B均值999受阻；派生批次A reused/B rerun、只有1个新分析任务及3个历史任务，输入、旧产物、源team字节保持。后台和汇总正确而Bot总览pipeline/reuse/acceptance均0，失败只落在缺失卡片断言。`red-summary.json`和原图/trace保留。
- 修复后真实Electron通过12.6s：三卡均1、宿主期望3/实际999、历史证明/复用1重跑1、派生汇总两项mean均3。切坞返回仍显示；280px明暗主题无横向溢出，已检查截图。该检查不是App重启验收。最初夹具把createBot响应包当Bot对象，保留于`desktop-fixture-envelope-error`，纠正公开data.bot.id后才得到上述有效业务红例。
- 相关11文件67项通过（7.72s），含既有真实Bot科研Native/Pi/SQLite验收。类型、完整Electron/CLI/UI构建和全库凭据扫描通过；保留既有direct-eval/大chunk提示。独立只读review未发现阻塞P0/P1/P2。

完整桌面回归的调查记录：首次6通过/1失败，原agent增量脚本遗漏默认折叠的“团队管理与原始记录”展开操作；TeamPanel与基线无差异。按现有science-pipeline桌面用例公开点击路径补齐操作，保持全部数据/可见性断言，独立复核通过。原失败图/trace留在`desktop-legacy-disclosure-error`。随后一轮被合盖休眠打断（系统日志`host-sleep-interruption.log`，12:40–13:34睡眠/唤醒），保留`desktop-host-sleep-interrupted`的5通过/2超时，不作为产品失败或通过证据，未扩大60s用例/45s轮询时限。正常唤醒后完整组7项通过（58.2s），包括新Bot科研总览、原Bot连续协作/用户问答、Bot选人组队、basic-error/numeric-error两数值边界及原agent增量复用。`regression-summary.json`确认7次正常退出、全部fixture和外层根删除；复用及宿主验收窄坞截图已核对。main结果见最终补记。

测试配置、数据库、Bot、工作区和profile均为私有fixture；只用localhost确定性推理和合成数据，程序验收不证明科学有效性；实际平台macOS arm64，不宣称其他OS实测。没有推送、发布或替换正式App。

## 后续

本项关闭不代表全部功能追平；仍须完成F14z完整来源语义矩阵，保留本仓更强的文件版本、checkpoint和交付保护及兼容修复。

main最终验收：相关11文件67项通过（10.27s），类型/完整重建/全库及暂存区凭据扫描通过；完整7项真实桌面再次通过（59.3s）。`main-summary.json`与分支源码指纹一致，7次正常退出（exitCode=0/signal=null），所有fixture及外层根删除，实际同Bot复用/历史证明/原文件保持再次成立。本次补记仅文档，本片关闭、保留分支；返回F14z完整来源矩阵，总goal继续active。
