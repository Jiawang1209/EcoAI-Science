# F11c Collaboration Workbench Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. 当前会话内执行，沿用用户批准的逐项本地合并流程。

**Goal:** 在 EcoAI 中补齐完整协作工作台、证据交接、当前上下文和实时调整，并完成四项累计用量覆盖。

**Architecture:** 按协议/纯投影、协调器观察与控制、宿主证据接线、React 工作台逐层迁移固定参考 `f8f0caab`。Native/store/service 的差异按功能补丁合并，保留自身更强的持久化、预算、冻结方案和路径保护。

**Tech Stack:** TypeScript、Zod、React/nanostores、Vitest、Electron/Playwright、现有 Jupyter 内核。

## Task 1: 四项累计覆盖

Files: `src/protocol/agent-usage-totals.ts`, `src/orchestration/agent-usage-totals.ts`, `src/ui/run-explanation.tsx`, `tests/orchestration/agent-usage-totals.test.ts`, `tests/protocol/agent-usage-coverage.test.ts`。

- [x] 新测试先断言 `AgentUsageTotalsSchema.parse({source:'host-epoch-deltas',input:10,output:4,cacheRead:2,partial:[],settledEpochs:2,unknownEpochs:0,lastSettledEpoch:2})` 返回 `coverageVersion:2,partial:['cacheWrite'],unknownEpochs:2` 且无 cacheWrite。初始空记录不会凭空增加未知轮；未来版本和不一致覆盖拒绝。
- [x] `npx vitest run tests/protocol/agent-usage-coverage.test.ts --maxWorkers=3`，预期因缺迁移和 cacheWrite 失败；保存 red-usage.log。
- [x] 协议使用严格旧三项 schema 与严格 v2 四项 schema union，旧解析后纯转换；新 initialUsageTotals 带版本2，settle 遍历四项。RunUsage 显示缓存写入。旧 store 测试明确提供第四项或期望其未知，保留重复/崩溃/预算断言。
- [x] 运行 `npx vitest run tests/protocol/agent-usage-coverage.test.ts tests/orchestration/agent-usage-totals.test.ts tests/ui/run-overview.test.tsx --maxWorkers=3`，预期全部通过。提交 `feat: track four-field cumulative usage with honest legacy coverage`。

## Task 2: 观察协议与协调器

Files: 新建 `src/protocol/agent-context-observation.ts`, `src/runtime/agent-context-sampler.ts`；修改 `src/orchestration/{store,service,execution-context,run-overview}.ts`, `src/protocol/run-overview.ts`, `src/runtime/types.ts`。

- [x] 迁入参考 `tests/runtime/agent-context-{sampler,native}.test.ts`，观察相关 store/service 测试按实际依赖添加；先跑 sampler，预期缺模块失败，保存 red-context.log。
- [x] 迁入纯有界 schema/sampler；在原 store 原子变更中增 observeContext，保持原 epoch 校验/预算。service 添加 observer stamp、订阅、route sample 归属及清理；changed 保留原调度逻辑，读失效独立通知。run-overview 保持当前 resultEpoch 严格投影，内部完整 trace 只供宿主，public 仍脱敏。
- [x] 运行 `npx vitest run tests/runtime/agent-context-sampler.test.ts tests/orchestration --maxWorkers=3`，全部通过后分次提交观察/协议实现。

## Task 3: 实时调整及证据交接

Files: 新建 `src/protocol/subagent-control.ts`, `src/subagent/{steering,handoff-sources}.ts`；修改 `src/protocol/context-handoff.ts`, `src/subagent/{context-handoff,child}.ts`, `src/orchestration/{store,service,execution-context}.ts`, `src/runtime/native.ts`。

- [x] 迁入 `tests/subagent/steering*.test.ts`, `tests/orchestration/steering.test.ts` 及参考新增交接测试；运行 `npx vitest run tests/subagent tests/orchestration/steering.test.ts --maxWorkers=3`，保存缺能力红灯。
- [x] 调整绑定 owner/child/epoch/requestID；接受、应用、中断回执持久化。契约任务拒绝调整，取消与退出清理适配器，未知不重放。交接版本2有界引用及规范摘要，版本1与 EcoAI 提示保留；引用回执必须 resultEpoch===epoch。
- [x] 同组测试加 `tests/runtime/task-dispatch-policy.test.ts tests/team/approved-plan-physical.test.ts` 通过后，分别提交控制和交接。

## Task 4: 宿主公开投影

Files: `src/protocol/{operations,task-artifacts,task-delivery-notice}.ts`, `src/workbench/{backend,tool-record}.ts`, `src/runtime/native.ts`, `src/subagent/child.ts`；事件/后端接线文件按现有 imports 定位。

- [x] 迁入对应 `tests/workbench` 工具记录、产物及 run-overview 测试，运行 `npx vitest run tests/workbench tests/orchestration/tool-record*.test.ts --maxWorkers=3` 保存缺操作红灯。
- [x] 添加 getToolRecord/checkTaskArtifact/controlSubagent 操作，保持原 setRunBudget 上界和全部既有操作。后端根据 owner+attempt+epoch 查验精确证据与版本，观察通知不携带正文。Native 增上下文与 steering 接线，所有旧授权、物理路径、取消、方案和清理流程保留。
- [x] 运行 `npm run typecheck`（实际 package 命令若为 check 则使用 package 定义）与上述组和 `tests/runtime/approved-plan.test.ts`；通过后提交宿主接线。

## Task 5: 协作工作台

Files: 参考新增 `src/ui/collaboration-*.tsx`, `collaboration-{model,member}.ts`, `agent-observation{,-view}`, `task-artifacts.tsx`, `task-timeline.tsx`, `use-run-overview.ts`, `state/collaboration-{view,return}.ts`；修改 `run-overview.tsx`, `team-panel.tsx`, `App.tsx`, `views.tsx`, `styles.css`, `i18n/en.ts` 以及子任务控制入口。

- [x] 迁入参考 `tests/ui/collaboration-*.test.*`, `agent-observation.test.*`, `task-artifacts.test.tsx`, `task-timeline.test.tsx`, `use-run-overview.test.tsx`，先跑 `npx vitest run tests/ui/collaboration-workbench.test.tsx --maxWorkers=3` 保存缺工作台红灯。
- [x] 共享 hook 按 client/owner 维护单次请求和尾随刷新，拒绝过时 revision；协作状态与已有 planning-constraints-view 独立。迁入组件和必要 CSS/翻译，按原品牌/组件接口适配。保留 F13b 结束按钮、稳定 key、表单草稿、取消和方案执行 CAS。
- [x] 同组 UI 及 `tests/ui/auto-arrangement*.test.* tests/ui/run-overview.test.tsx` 通过，分次提交共享观察、默认/展开工作台和导航/控制。

## Task 6: 完整验收与合并

Files: 新增/迁入 `e2e/{collaboration-network,agent-observation,collaboration-outcome,collaboration-stopping,collaboration-workbench,subagent-steering,subagent-steering-epoch}.spec.ts` 及必要本地 mock；`docs/reviews/2026-12-03-catchup-f11c-collaboration-workbench.md`，master plan，gap review，DEVELOPMENT_HISTORY。

- [x] 原类型检查、构建、全量非真实内核 Node/UI；真实 kernel 串行运行，显式 `/usr/bin/python3` 和 `/usr/local/bin/R`。全部日志存外部 f11c 审计目录。
- [x] 单进程 Electron 跑新增协作/调整与旧方案、任务契约、流水线、预算、退出回归；检查真实截图、窄窗/暗色/英文/返回状态和版本变化。原视觉与性能门槛保持。
- [x] 按 requesting-code-review 做只读独立审查，修复明确问题并重跑必要检查；记录通过/跳过/边界。
- [x] 更新文档、至少按上述切片多次提交。确认 main 和分支干净后 `git merge --no-ff codex/collaboration-workbench`，main 定向复验相同内容，追加验收记录。只清理已合并且干净的本轮 worktree，保留分支和审计证据。继续 F14，不将总目标提前完成。

自查：Task1-6 分别覆盖设计1-6及验收；不复制参考旧预算/持久化逻辑，禁止生产数据测试。计划中的文件集合以现有仓库已发现入口为准，新增依赖在实际红灯时逐项验证并记录。

Task 1 验收：实际红灯 4/5；修复后 21 文件 174 测试通过，类型检查通过。增加持久化旧记录只读字节不变、第四项结算与原预算一次计数的真实 store 测试。partial 零仍未知，不冒充已观察零。

Task 2-4 证据：上下文核心 23 文件194通过；子进程/交接/控制核心46文件399通过；Native实际观察及原冻结/授权回归29文件248通过；宿主协议、精确工具记录、产物和共享观察29文件445通过。分别保存缺模块/缺能力/旧覆盖红灯和各层绿灯日志。公开 trace 只在边界脱敏，内部引用供宿主精确读取；保留严格 resultEpoch。参考测试中直接伪造持久 epoch 被本仓更强校验拒绝，改为只读 get spy 验证相同失效分支，未放松持久化约束。

Task 5 已完成实现与组件验收：工作台、状态、App导航与子任务控制已接线。完整UI发现旧单监听夹具被新独立订阅覆盖，改成真实多监听广播并保留原断言；区分role=tab与role=button的名称扫描，主会话仍禁止steer，子任务独立代次协议有专门断言。额外补方案卡任务验收统计和不可读时未知，不将缺失记录当0。实际桌面及最终回归尚未验收，禁止提前合main。

审查及最终Node/UI：三个独立P2均先红后绿；独立11文件102项复核通过。实际Team runner补接上下文数值生产，真实跨轮/owner/重启验证通过。最终完整Node/UI741文件7377通过、10既有条件跳过（275.50秒）。实际桌面旧新整批及串行内核、原视觉/性能仍在验收；不提前合main。

最终补丁验收：只读观察回调隔离/新订阅身份回放2项先红后绿，6文件59通过、独立3文件8通过；包含补丁的完整Node/UI742文件7379通过、10既有条件跳过，真实串行内核47和原14视觉通过。累计70不同桌面场景均有通过证据，含最新版4项实机复验；批次及失败定位修正见F11c报告，性能和本地main待完成。

3原性能全通过：输入p95 26ms、IPC41274字节、6组重画均3；4xCPU最长518ms/帧p95 366ms保留边界。分支验收已完成，准备no-ff本地main集成，末项待main实际复验后勾选。

本地main验收完成：15次分步提交以2a1ae21c合入，合并树一致；main类型/重建、117文件1196项及5项真实Electron通过。仅已合并干净worktree已移除，分支7801c516和外部证据保留。F11/F11c完成，F14继续，总goal保持active。
