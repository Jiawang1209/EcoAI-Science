# F13b Approved Science Plans Implementation Plan

> 使用既有授权的本地main流程，执行计划/TDD/独立只读审查。实现单线推进，不委派并行实施，不推送或发布。

**Goal:** 人确认科研条件与实际批准执行衔接，保留旧方案兼容和F12/F13a边界。
**Architecture:** PlanBook来源CAS+纯安排/就绪协议，宿主绑定契约目录，冻结批准快照接入已有Team/预算/排空；独立草稿界面而不提前冒充F11c工作台。
**Design:** [科研方案设计](../specs/2026-12-03-approved-science-plans-design.md)。无新依赖。

## 1. 基线、声明与来源

- [x] main `26eb9447`干净；F13a移除自有worktree且分支/证据保留。新`codex/approved-science-plans`；10文件168项现有方案基线通过，DAWN `f8f0caab`只读。
- [ ] 迁移当前纯protocol task-arrangement/executable-arrangement与对应test、source/context/catalog/ready/PlanBook测试先红，不拿未来完整协作UI依赖当空字段。
- [ ] 实现共享安排解析/序列化/contractRef与就绪，protocol planning-contract-source/approved-plan，runtime planning-contract-context，tools plan-contract-bindings/get-plan-contracts。方法/单位/数量/审阅/依赖/输入输出不降级正反转绿，多次提交。
- [ ] PlanBook增量加入严格来源CAS、方案binding/review、私有executionSnapshot与原子存盘；保留旧方案文件保护/回退/远端读写/改稿。缺失、损坏、异主、陈旧路线、source复用与磁盘失败不静默弱化。定向测试通过再提交。

## 2. 冻结批准与原子执行

- [ ] 先移植team approved-plan/budget、runtime approved-plan/product-source/unit-readiness、tools product-plan-contracts/planning-readiness、workbench source测试，核对实际红灯。
- [ ] 实现freezeApprovedPlan/adapt/approvedTaskSettings和review预留；实际版本、物理路径/别名、独立角色、依赖输出、当前权限/模型/配置冻结与无重放。增量扩展team types/state/recovery/scheduler/tools，保留F13a所有权CAS、原子预算、四字段用量与旧Bot行为。
- [ ] Native增加批准生命周期controllers/执行上下文/待创建Bot防竞态；source getter/CAS、目录工具、propose_plan、answerPlan与真实派单/暂停/继续/结束接线。所有async后复核owner/generation/source/计划/文件；受控Python仍位于既有授权与溯源内部，async批准后dispatch重验保留。
- [ ] backend/session/types仅补所需source/批准操作及范围检查；严格protocol/schema/mock同步到8.49，不改SQLite。真实Pi/Bot/SQLite、取消/重开/输入改动/方案降级及current身份竞态通过后提交。

## 3. 人确认界面与实际产品路径

- [ ] 先补UI来源表单/单位缺失/就绪/批准进度、plan-card与owner/client/cancelVersion草稿测试。
- [ ] 在既有Team/总览入口挂独立规划来源表单；owner草稿状态独立可复用，不依赖未来F11c整体图。异步save/read拒绝过期结果，来源revision与路线明确，确认只存元数据；中英及样式/严格mock完整。
- [ ] 方案卡展示实际就绪/来源/批准状态；专用执行控制走真实Team，旧方案保留原使用路径。迁移共享确定性模型场景与dev:mock，真实Electron覆盖保存条件→提案→改稿/批准→文件/回执→重开/显式恢复，截图实际检查。

## 4. 完整验收与本地main

- [ ] 类型/完整构建、完整Node/UI，真实内核单独串行；相关旧主路径与新桌面场景、14视觉不改基线、3原性能。保存原失败/根因，独立只读审查并先红后绿修复，不调低门限或跳过。
- [ ] README、唯一DEVELOPMENT_HISTORY、差距快照追加、主台账和本轮验收；多次提交后no-ff合本地main，对照实现一致，main重建/定向/真实桌面复验，清理自有worktree并保留分支/外部证据。
- [ ] F13b完成后勾选F13总项，继续F11c完整协作/累计四字段覆盖/实时纠偏/证据交接与F14所有适用变化审计；总goal保持active直到全部完成。
