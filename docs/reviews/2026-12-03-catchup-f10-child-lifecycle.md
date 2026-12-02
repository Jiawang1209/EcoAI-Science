# F10 子任务生命周期与持久恢复验收

分支 `codex/child-lifecycle`，基线 EcoAI `b106906a`；冻结比较点 DAWN `f8f0caab`。以独立生命周期提交 `e8a90d6f`、竞态修复 `8dc48839` 为基础，另补适用的旧索引恢复修复；没有整体覆盖 Native、产品身份或编辑器。分支完整验收后，已按授权合入本地 main 并完成复验。

## 功能与边界

- 普通子任务、Team、Bot 使用父会话独立的协调器，共享默认4个执行名额、每个子级串行；旧批次8任务上限、Team DAG/attempt 和 Bot 产物锁保留。
- 稳定身份包含父会话、后端类型、地址和成员代数。移除同名成员后，即使同毫秒重新加入，也不能被旧轮次结算覆盖。
- `start_subagent` 后台立即返回接收回执，`send_subagent_message` 排队续同一转录；`list_subagents`、带 revision 的 `wait_subagents` 和 `interrupt_subagent` 提供控制。方案模式仅放行 list/wait；旧坞内的用户续问保持仅子转录语义。
- version1/owner 约束的 `orchestration/state.json` 原子写入、权限0600；损坏、未知版本、外来归属拒绝打开并保留原件。新消息与解除旧暂停同一事务提交；重复 requestId 内容冲突拒绝，旧重放不会解除后来的停止。
- 运行中重开标记 interrupted，不自动重放未知文件副作用；未开始且未暂停的队列在父级就绪后恢复。保留旧 meta/transcript/team；索引空写入后崩溃可修复，旧失败原因保留，已有新轮次/消息事实不被旧 meta 覆盖。
- 关闭同步封准入、取消并等待真实后端 close，重复 stop 复用同一 Promise，清理完前同 ID 禁止重开。启动期间收到停止意图，恢复队列不派出；等待启动后再获取并关闭当代协调器。
- 结果 outbox 仅在当前 Pi 分支和实际 JSONL 同时存在稳定回执后确认送达；纯内存回执、写盘失败、暂停/关闭不能唤醒父级。completed 表示后端成功，不表示科学质量或文件验收。
- 协议8.43→8.44（TeamSnapshot 可选 orchestrationId），旧成员兼容；SQLite schema20不变，无新依赖。F11 冻结交接/预算/协作总览、F12 科研证据验收、F13 流水线继续独立切片。

## 已执行验证

- 旧执行器/调度器/状态/真实子进程基线4文件55通过。新增生命周期测试先红灯；首轮核心6文件25通过，完整定向13文件92通过。旧索引新增6例先4失败、后全通过；合计14文件98通过。
- 第一次全量626文件，6470通过、2失败、10既有条件跳过：旧协议期望仍8.43；旧 Bot owner 用例等到了派单时已经匹配的历史事件。协议按新增可选字段同步；Bot 测试明确等 turns1、idle 与 completed/真实output，再保留 owner 不得冒充新范围的原断言。兼容性27文件328通过。
- 按 requesting-code-review 独立只读审查发现三项真实问题，均先新增失败复现：停止 Team 后新指令不恢复准入；消息 enqueue 后、解除暂停前失败会卡队列；启动期间 stop 捕获不到后建协调器，可能漏收恢复子进程。保存 `review-red.log`、`start-stop-red.log`。
- 修复后8文件48通过；独立复核11文件76通过，没有新增可操作缺陷。额外真实进程组（含后代）取消/close验证5项通过。故障注入和起停测试均有 finally 清理，仅使用测试新建进程。
- 最新类型检查、完整构建通过；完整 Node/UI626文件6476通过、10既有条件跳过（160.37秒）。没有把这些结果等同真实模型质量、跨平台验收或科学准确性。
- 真实重开补验发现后台任务卡未恢复：旧 `补子agent组` 只识别 `subagent`，新增 `start_subagent` 的已落盘结果虽未丢失，但无法从原卡片进入子转录。增加带目录特殊字符的卡片恢复测试先失败，再让两个工具共用既有安全目录恢复入口；9文件53通过，独立复核9文件58通过。恢复只读 meta，不启动任务。完整实机用例保留“恢复前后 state JSON 完全一致”的判据。
- 原 Electron 子任务测试还暴露两处测量竞态：错误完成时工具行自动展开，旧动态 `aria-expanded=false` locator 会消失；流式自动滚动时两次 boundingBox 跨帧，导致垂直布局比较失真。现在先等工具完成、用稳定工具行定位，再读取展开状态；两张卡在一次 evaluateAll 同帧取矩形，保留原上下排列/左对齐断言。首次失败截图、trace 和后续结果均保留，没有放宽几何阈值或更新视觉基线。新增重开场景最初还误用临时会话 `.session-list`，已改用明确项目会话名称进入目标记录。
- 后台卡恢复修复后的最新完整 Node/UI：626文件6477通过、10既有条件跳过（164.40秒）；类型检查和完整构建通过。真实 Electron 后台启动→完成→关应用→重开→原卡→原子转录的完整用例通过（6.7秒），前后状态 JSON 完全不变，没有重新执行或新增回执。已查看重开前后截图。
- 最终58项 Electron 全部通过（4.8分钟），没有跳过。包括上述后台重开、旧 single/parallel/chain/未知角色、子坞过程与只写子转录的续问、Team依赖和Bot持续协作，以及F07—F09真实Python/R、回环SSH/SFTP、选区/撤销/审阅/关联、PNG/JPEG/SVG原文导出和Notebook、首页/引导/布局。模型仍为本地确定性服务，不代表真实供应商或科学准确性。
- 14项既有视觉检查全部通过（33.1秒），没有更新截图基线。
- 3项性能检查全部通过（1.5分钟）：输入p95为31ms，事件IPC39438bytes，六组输入表面重画均3次；150ms/1MB/7次的原门限不变，帧时间只作为诊断。原始JSON归档于外部 `performance-results/`。

本地 main 通过 no-ff 合并 `af80a367`。src/tests/e2e/package/lock 与验收分支逐项比较一致；main 完整重建通过，51文件595条定向检查全部通过（5.87秒），覆盖协调器/工具/恢复、普通子任务、Team、Native内核清理、Bot接入、真实Pi/子进程和协议/权限。之后仅补 docs 完成记录；本轮 worktree 移除，分支与外部证据保留。总目标仍 active，继续 F11—F14。

## 隔离运行与证据

证据根：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f10/`；参考源码/测试只读归档在 `reference-8dc/`。保留首次失败与后续修复日志，最终为 `full-accepted.log`、`electron-regression/`及同名日志、`visual-final/`及同名日志、`performance-final/`及同名日志。已查看后台任务重开前后实际截图。

定向回放：`npx vitest run --project node tests/orchestration tests/runtime/orchestration.test.ts tests/integration/orchestration.test.ts tests/team/recovery.test.ts tests/subagent/orchestration-recovery.test.ts tests/subagent/executor.test.ts tests/team/scheduler.test.ts tests/team/state.test.ts tests/integration/subagent-child.test.ts`。完整检查：`npm run typecheck`、`npm run build`、`npx vitest run --project node --project ui --maxWorkers=4`。

实机回放使用 `DAWN_TEST_PYTHON=/usr/bin/python3 npx playwright test`，选择 `orchestration`、`subagent`、`subagent-view`、`team`、`bot-collaboration`，以及 F09 保留的 `plot-gallery`、`code-editor-ai`、`linked-script`、`code-editor`、`code-editor-wrap`、`code-editor-runtime`、`script-preview`、`notebook-rich-export`、`app-home`、`responsive-workbench`、`onboarding-startup` 的 `.spec.ts` 文件；R 用例继续显式 `/usr/local/bin/R`。视觉：`npx playwright test e2e/visual.spec.ts`；性能：`npx playwright test -c playwright.perf.config.ts`。输出路径均指向本轮外部证据根。

测试模型是本地确定性 HTTP 服务；Pi、子进程、转录、状态文件与回执落盘真实执行，Team/Bot 各有适配/隔离 Electron 运行。正式 App 配置、数据库、凭据、安装身份和系统 Keychain 不作为材料；无推送、发布或安装版替换。其他操作系统、任意真实供应商、任意慢机器及科学准确性未在本切片验收。
