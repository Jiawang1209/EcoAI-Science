# F13a Science Pipelines Implementation Plan

> Agentic workers: use superpowers:executing-plans inline, TDD and the existing authorized local-main workflow. Implement on this single mainline; request an independent read-only reviewer before integration.

**Goal:** 实现可验收的三阶段科研流程、内容版本与恢复、批量/增量采用及审阅轮次预留，保持F12授权与生命周期边界。

**Architecture:** 纯协议与归约器描述有界流程；已有Team/协调器执行；F12工具和宿主finalizer核验实际证据。ArtifactStore保留版本身份，路线CAS避免覆盖，复用显式派生。Native/backend增量接线，公开快照与双语界面仅展示事实。

**Tech Stack:** 既有TypeScript/Zod/Pi/React/Vitest/Playwright、SQLite/artifact worker和真实R/Python；无新包。

## 1. 协议、状态与缺失能力

- [x] 在`codex/science-pipelines`隔离worktree验证F12基线，62文件467项通过；主分支`c61fcd01`与DAWN`f8f0caab`干净。
- [x] 移植当前`tests/team/science-pipeline*`、science-batch/parallel/recovery/paths/derivation/reuse、对应protocol和recovery测试，先保存缺失模块失败。检查测试所需现有接口，不删后续修复断言。
- [x] 新增`protocol/science-pipeline.ts`、science-template/batch/reuse/route-context；`science-reuse`重导出F12独立ScienceEnvironmentSchema，保持现有引用一致。增量扩展team/types/state/task-snapshot，私有与公开投影分开。
- [x] 新增`team/science-pipeline.ts`、science-batch/paths/facts/summary/templates/reuse/pipeline-versions/recovery；阶段、实际版本、独立角色、修正上限、汇总、派生及恢复正反例转绿，分步提交。

## 2. 原子审阅预留与调度

- [x] 先移植独立预算/预留/恢复和任务attempt测试；扩展`protocol/run-budget.ts`、run-explanation所需attempt绑定、`orchestration/budget.ts`、store/service的规范预留、消费/释放/恢复核对。保留四项token、原子begin/settle和取消诊断、持久错误传递。
- [x] 增量接入`team/scheduler.ts`的固定流程、冻结角色、阶段推进、批量并发上限和纯宿主汇总；任务attempt/review admission传递到同一协调器。普通/Bot外部派单、邮件和重派不能改变固定流程。
- [x] 普通与Bot统一重开恢复，先持久失效再中断；显式恢复前核对内容、来源、revision与实际排空，不自动重放。定向回归和真实自有进程退出通过后提交。

## 3. 模型工具、宿主与版本

- [x] 新增`team/science-pipeline-tools.ts`，开始/状态/恢复/取消使用所有者、requestId、路线revision、状态revision和实际文件核验；异步后重复准入核对，崩溃窗口不启动孤儿。批量命名空间及物理路径、变更来源/环境和显式强制重跑有红绿。
- [x] `runtime/native.ts`接线当前路线、模型/角色冻结、recordInputs/recordReceipt及执行器构建指纹；普通Team/Bot适配复用F12 scope，保留受控执行在gatedTools内部、批准后实际dispatch重验、所有旧启停/交接/预算修复。不可整体复制Native。
- [x] 接入真实路线/内容CAS写回，版本失败保留回执和冲突而不覆盖。先出方案/讨论门阻止新执行工具，成员不能开启嵌套流程；`workbench/backend.ts`固定当前团队与Bot归属保护增量同步。
- [x] 当前DAWN的真实Pi/Native Bot/SQLite正确与错误数值、版本恢复/增量复用测试先红后绿，使用本地模型、真实解释器和自有临时数据；分次提交。

## 4. 公开状态、预算与实际界面

- [x] `protocol/events.ts`公开PipelineSummary/ScienceBatchSummary及复用来源，剥离私有settings/角色正文；协议8.48及严格mock/版本断言同步。新增操作必须同次完整mock，不能用空值伪装。
- [x] 新增/接线`ui/science-pipeline-status.tsx`、science-reuse-status和所需acceptance状态；现有team-panel与run-budget中英文同步，预留解释保留未知用量边界。组件先红后绿；旧主题/窄屏/所有者隔离和草稿边界回归。
- [x] 迁移并适配共享`mock-science-*`推理场景及真实Electron：三阶段、修正/阻塞、数值错误、并发2、派生仅重跑失败项、全采用零新分析、输入/环境变化、重开恢复和路线冲突。保存截图/真实产物并查看；与dev:mock同一套模块。

## 5. 验收、本地集成与后续

- [x] 类型/完整构建、全量Node/UI；真实内核单独串行，桌面主路径、14视觉不改基线、3原门限性能。独立只读审查，实际问题先失败再修复并复验；不以放宽断言或跳过掩盖问题。
- [x] README、唯一DEVELOPMENT_HISTORY、gap追加、主台账与本轮验收记录；多次提交后no-ff合本地main，比较源码/测试/e2e/scripts/包清单，main重建/定向/实际主路径复验。清理自有worktree，保留分支和外部证据，不推送或发布。
- [ ] 完成F13a后独立F13b科研方案来源/批准派单/就绪入口；F13总项两者验收前保持未完成。随后F11c完整协作与四项覆盖/实时纠偏/证据交接、F14所有适用变化审计（含R并行观察），总目标范围不缩减。

阶段记录：已分步提交状态机、模型工具、原子审阅预留、Native实际执行和双语状态。44文件356项定向、17项实际Pi/批量增量、6项Native Bot/SQLite、21项界面通过。桌面首8项5通过；两项文案标点失败已保留原断言修正，一项重开用例补先进入原会话。独立只读审查2项P2（宿主零模型用量、批量只读名单）均先复现，修复复验进行中。完整验收与本地main集成仍未完成。

分支最终验收：688文件6920项Node/UI（10既有条件跳过）、串行10文件47真实内核通过；累计88不同桌面场景有通过证据（原批85通过/2路径跳过/1导航失败，原3项完整复验通过）；14视觉32.6秒不改基线，3原性能通过。独立复核含当前team/scheduler/coordinator异步CAS边界。main集成与main复验下一步；F13a与总项暂不勾选，F13b/F11c/F14继续。

本地main集成完成：`2b8fe481`，代码与验收分支一致，main类型/重建、73文件744项、15项真实桌面全部通过。F13a完成，保留分支和外部证据并移除自有worktree；F13b/F11c/F14及总goal继续。
