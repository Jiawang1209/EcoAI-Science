# F11b Run Budget Implementation Plan

> For agentic workers: use superpowers:executing-plans inline. Follow TDD and commit each coherent stage. Existing user authorization covers implementation and local main integration.

**Goal:** 在现有协调器内提供持久委派预算、可核验执行解释/用量及可靠退出排空。

**Architecture:** Store 原子记录预算及活跃 epoch；Service 控制准入、取消和真实清理。适配器提供当轮用量及阶段事实，现有概览投影和 UI 展示，SessionManager/MCP/kernel 对退出报告实际结果。

**Tech Stack:** 现有 TypeScript、Zod、Pi、React、Vitest、Playwright/Electron；无新增依赖。

## 1. 预算账本及宿主事实

- [x] 跑现有 orchestration 基线，保存结果。增加 budget/explanation/usage 测试，确认实际缺失失败，提交测试。
- [x] 新建 protocol/run-budget、run-explanation、task-observation、agent-usage-totals 及 orchestration/budget、execution-context、agent-usage-totals。预算 maxRuns 1..10000、maxElapsedMs 1..7天、maxTokens 1..1e9，安全整数累计。
- [x] 精确修改 store.ts：向后兼容可选字段、纯 parser 检验、beginRun/settleRun 原子令牌、重启未知结算、256 事件、阶段耗时。保留 handoff 和 enqueue 原子性。
- [x] 修改 service.ts：每次准入检查、计费后调用、总历时 timer、预算取消不提前释放 slot；关闭/写失败仍清理。定向回归后提交。

## 2. 用量与锁/阶段适配

- [x] 对 session-usage 的错误零占位、溢出和不完整覆盖先写失败测试；最小修复。
- [x] 子任务 child/child-task/done/executor、Team 和 Bot 传递当轮 observation，取消但有回执仍保留用量；缺回执为未知。先失败、后实现，回归并提交。
- [x] output-locks/执行上下文报告真实等待、实际资源与持有者；测试不相干目录、别名、排队和取消。不引入 F12 契约依赖。

## 3. 运行概览与预算配置

- [x] 扩展 run-overview 的只读预算/历史/用量投影，冷读不写。新增 setRunBudget，协议 8.45→8.46，完整 mock/协议测试同步。
- [x] UI run-budget/run-explanation 在现有概览中展示；中英文、revision 冲突、owner 切换、迟到响应、草稿与冷读边界先测试再接线。
- [x] 类型/完整构建及宿主/UI 定向验证，提交。

## 4. 可靠退出

- [x] SessionManager pending start 与同步 admission fence、Native 根回合/协调器 pending work、MCP closing promises、kernel reportErrors 写失败用例。
- [x] 实现真实 drained/deadline/failed 和可选隔离诊断；关闭期间拒绝新准入，仍等待已有后端清理。保留 EcoAI 内核及 F10 启停屏障。
- [x] 实际 Electron 根回合/MCP/排队子任务退出验证，提交。

## 5. 验收及集成

- [x] 隔离 Pi/Electron 实际预算用完、token 未知、历时取消、重启/并发改限额及状态展示，查看截图。
- [x] 类型/构建、全量 Node/UI、适当 Electron/视觉/性能与只读代码审查；修复后重验对应失败点。
- [x] 更新验收、开发历史、主追平计划及 gap 进度；按授权合本地 main，再构建和定向复验，移除本轮 worktree 保留分支/证据。
- [ ] F11b 完成后继续 F12→F13→F11c→F14，不能将 F11a/F11b 当作整个追平目标完成。

审查补充：隔离复现后修正活跃结算写盘失败漏传、MCP 初始化取消漏等两项 P2；第三项将预算扩为 input/output/cacheRead/cacheWrite 四项计费，缺失缓存写入回执保持未知。既有子级累计 UI 展示三项已跟踪字段，预算总计包含四项。三个原始复现均经只读复审关闭。类型/构建通过，Pi/Electron 专项14项通过；完整回归、新增未知用量及排队子任务退出场景仍在验收，完成前不合并 main。

最终分支验收：641文件6596 Node/UI通过、10既有条件跳过；完整73实机通过，之后针对后台回执/独立进程组追加5项及19项复验，累计74不同场景；真实revision竞争另复验通过。14视觉与3原门限性能通过，无快照更新。新发现的后台回执丢失、Pi bash独立进程组残留均先红后绿，原归属和冻结交接守卫保留，见 [F11b验收](../../reviews/2026-12-03-catchup-f11b-run-budget.md)。接着按授权合本地main并复验。

已完成本地main集成：merge `8d8ccd22`，与验收分支源码/测试/包清单一致。main重建、74文件854项定向（1既有条件跳过）及2项真实Electron复验通过。worktree已移除，分支/证据保留；不推送/发布。下一项F12继续独立分支，总目标保持进行中。
