# F13b Approved Science Plans Implementation Plan

> 使用既有授权的本地main流程，执行计划/TDD/独立只读审查。实现单线推进，不委派并行实施，不推送或发布。

**Goal:** 人确认科研条件与实际批准执行衔接，保留旧方案兼容和F12/F13a边界。
**Architecture:** PlanBook来源CAS+纯安排/就绪协议，宿主绑定契约目录，冻结批准快照接入已有Team/预算/排空；独立草稿界面而不提前冒充F11c工作台。
**Design:** [科研方案设计](../specs/2026-12-03-approved-science-plans-design.md)。无新依赖。

## 1. 基线、声明与来源

- [x] main `26eb9447`干净；F13a移除自有worktree且分支/证据保留。新`codex/approved-science-plans`；10文件168项现有方案基线通过，DAWN `f8f0caab`只读。
- [x] 迁移当前纯protocol task-arrangement/executable-arrangement与对应test、source/context/catalog/ready/PlanBook测试先红，不拿未来完整协作UI依赖当空字段。
- [x] 实现共享安排解析/序列化/contractRef与就绪，protocol planning-contract-source/approved-plan，runtime planning-contract-context，tools plan-contract-bindings/get-plan-contracts。方法/单位/数量/审阅/依赖/输入输出不降级正反转绿，多次提交。
- [x] PlanBook增量加入严格来源CAS、方案binding/review、私有executionSnapshot与原子存盘；保留旧方案文件保护/回退/远端读写/改稿。缺失、损坏、异主、陈旧路线、source复用与磁盘失败不静默弱化。定向测试通过再提交。

## 2. 冻结批准与原子执行

- [x] 先移植team approved-plan/budget、runtime approved-plan/product-source/unit-readiness、tools product-plan-contracts/planning-readiness、workbench source测试，核对实际红灯。
- [x] 实现freezeApprovedPlan/adapt/approvedTaskSettings和review预留；实际版本、物理路径/别名、独立角色、依赖输出、当前权限/模型/配置冻结与无重放。增量扩展team types/state/recovery/scheduler/tools，保留F13a所有权CAS、原子预算、四字段用量与旧Bot行为。
- [x] Native增加批准生命周期controllers/执行上下文/待创建Bot防竞态；source getter/CAS、目录工具、propose_plan、answerPlan与真实派单/暂停/继续/结束接线。所有async后复核owner/generation/source/计划/文件；受控Python仍位于既有授权与溯源内部，async批准后dispatch重验保留。
- [x] backend/session/types仅补所需source/批准操作及范围检查；严格protocol/schema/mock同步到8.49，不改SQLite。真实Pi/Bot/SQLite、取消/重开/输入改动/方案降级及current身份竞态通过后提交。

## 3. 人确认界面与实际产品路径

- [x] 先补UI来源表单/单位缺失/就绪/批准进度、plan-card与owner/client/cancelVersion草稿测试。
- [x] 在既有Team/总览入口挂独立规划来源表单；owner草稿状态独立可复用，不依赖未来F11c整体图。异步save/read拒绝过期结果，来源revision与路线明确，确认只存元数据；中英及样式/严格mock完整。
- [x] 方案卡展示实际就绪/来源/批准状态；专用执行控制走真实Team，旧方案保留原使用路径。迁移共享确定性模型场景与dev:mock，真实Electron覆盖保存条件→提案→改稿/批准→文件/回执→重开/显式恢复，截图实际检查。

## 4. 完整验收与本地main

- [x] 类型/完整构建、完整Node/UI，真实内核单独串行；相关旧主路径与新桌面场景、14视觉不改基线、3原性能。保存原失败/根因，独立只读审查并先红后绿修复，不调低门限或跳过。
- [x] README、唯一DEVELOPMENT_HISTORY、差距快照追加、主台账和本轮验收；多次提交后no-ff合本地main，对照实现一致，main重建/定向/真实桌面复验，清理自有worktree并保留分支/外部证据。
- [x] F13b收尾：勾选F13总项并进入F11c；完整协作/累计四字段覆盖/实时纠偏/证据交接与F14所有适用变化审计保持完整，二者及总goal仍未完成。


## 已保存分阶段证据

外部根 `/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f13b/`。核心16文件109通过；批准模型目录额外反例先红后绿，运行时29通过。界面先红、独立owner草稿/澄清/取消及安排43通过，挂载后74通过；实际重复key反例9个面板→1个、完成安排的结束入口、backend漏传executionTeamId均已复现修复。

首轮真实Electron来源/就绪各因重复key失败；修复后因backend滤掉绑定身份走旧执行而失败，再修复后7场景43.1秒通过。另2项真实冻结DAG/停止重开20.2秒通过，未放宽任务数、宿主验收、原始字节不变与无新请求断言。已查看暗色窄窗和实际双任务验收截图；真实Python结果`n=3,mean=2,unit=m`。

独立只读审查发现跨任务硬链接/批准后目录symlink的P1，6个实际工具/解释器准备反例先红；冻结全DAG物理路径、拒绝多硬链接输出，并在异步核验后/工具写入前/受控spawn紧前/验收前后复核。保留F12授权入口；不把普通shell称作文件系统沙箱。修复定向60通过，独立6文件65通过，原P1关闭。

完整Node/UI首轮711文件7083通过、2个旧名单/版本固定期望失败、10既有条件跳过，257.03秒。期望已与新增只读工具/8.49说明同步，原门保持；包含物理路径修复的完整复跑与110项桌面主路径进行中。内核、视觉/性能、main集成尚未完成，不把本条作为最终验收。


物理路径补充修复`dc1cbbe3`：跨任务碰撞与保留raw路径采用已有输出锁的NFD+lowercase口径；四个大小写/Unicode反例原先失败、现通过，普通执行范围的真实raw大小写写入也拒绝。独立最终5文件66项通过，无新增确定P1/P2。第二轮完整712文件7093项通过（10既有条件跳过），最终包含此补充修复的完整复跑进行中。两项冻结执行/停止重开桌面通过，110主路径当前尚未结束。


最终完整核心回归712文件7098项通过（10既有条件跳过），270.52秒；真实内核10文件47项无跳过、36.59秒，14视觉34.5秒未改基线。110项旧新桌面单批通过9.6分钟，最新版9项规划/执行复验1.1分钟通过。

终端补充：两个先红回归揭示绑定方案仍转旧执行话及CLI伪造父消息/等待状态。`a7181f16`使helper调用原租约下的冻结执行入口，保留返回executionTeamId、不扩大$plan决定或附件边界；3文件50项及独立相同复核通过。4项真实终端（含新冻结DAG）33.2秒通过。累计111不同桌面场景通过；含终端补充的完整Node/UI最终复跑和性能待结束。


分支最终：712文件7100项Node/UI通过（10既有条件跳过）、类型/完整构建通过；47真实内核、14未改基线视觉、110单批桌面与累计111不同场景通过。3原性能通过：p9527.7ms、IPC40815bytes、6组重画均3；4xCPU长历史最长558ms/帧p95333ms，保留慢机边界。原JSON已外置。待本地main no-ff与重建/定向/桌面复验；F13总项仍未勾选，F11c/F14不缩减。


本地main验收完成：18次分步提交no-ff `bd4e229b`，代码/测试/包清单一致，main类型/重建、88文件961项与28真实桌面全部通过、无跳过。已清理本轮worktree，保留`codex/approved-science-plans`和外部证据。F13b及F13总项完成；F11c与F14继续，goal保持active，不推送或发布。
