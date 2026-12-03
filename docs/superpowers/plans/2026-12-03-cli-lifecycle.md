# F14b External CLI Lifecycle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. 继续当前会话及已授权本地main合并流程。

**Goal:** 外部CLI连续轮次真实串行，停止/中断撤销排队调用并按实际资源排空返回。

**Architecture:** owned-process tracker复用本仓进程树；Claude/Codex各自保留协议和生命周期，CliRuntime维护队列/代次/准入。错误或清理超时不发布假成功。

**Tech Stack:** TypeScript、Node child_process、Vitest、现有Electron/Playwright夹具；无新增依赖。

## Task 1: 真实进程红灯

Files: 新增 `tests/runtime/cli/{process-cleanup,runtime-cleanup}.test.ts`。

- [x] `npx vitest run --project node tests/runtime/cli --maxWorkers=2`，6文件80项通过，保存baseline.log。
- [x] 从固定参考迁入两份真实进程回归，新增cleanup-deadline.ts；所有可能挂住的收尾均有1.5秒期限，finally只清理记录的私有PID。
- [x] 两文件13项真实进程红灯：连续输出/真实PID/撤销均暴露旧缺陷，保存red-cli.log，finally执行清理。
- [x] 有效红灯独立提交79c4cfc8。

## Task 2: tracker和driver

Files: 新增 `src/runtime/cli/process.ts`；修改 `src/runtime/cli/{claude,codex}.ts`。

- [x] tracker按真实close/1000ms期限排空，保留本仓killOwnedProcessTree更强语义；失败后清除仅在途的缓存，使重试仍等待实际close。
- [x] 两driver POSIX detached、child身份守卫、清理重试和诚实的idle/exited；Claude完整模型提交锁及resume，Codex当前Live thread_id守卫。
- [x] 真实清理/原driver/model测试及类型检查通过，9b778dcc、2a49731f及后续审查修复分次提交。

## Task 3: 队列、撤销和失败语义

Files: `src/runtime/cli/runtime.ts`，扩展两份cleanup测试及必要新反例文件。

- [x] Live队列调用真正串行，epoch撤销旧排队调用；stop/abort排空期间关闭新准入，资源失败可重试。
- [x] cleanup-failure.test.ts最终14项含注入失败与真实模型并发，初始六项/追加生命周期/中断准入/审查发现均保存红绿；模型验证精确Live而非队列epoch。
- [x] 最终相邻13文件163项及类型/构建通过；失败恢复/模型确认/并发切换分别提交。

## Task 4: 实际桌面与完整Node

Files: 新增 `e2e/cli-lifecycle.spec.ts`；按实际已有夹具结构放置专用fake CLI；本切片review、总台账、差距追加及唯一DEVELOPMENT_HISTORY。

- [x] 专用假CLI与原UI/IPC共6项真实Electron场景，补强后15.4s、变异恢复后15.0s通过；同步spawn/stdin记录消除提前派发假绿，返回立即检查PID、150ms后检查最新日志；Claude后代跨result存活直至换模型。原账本/thread_id另由既有场景回归。前批次tab定位/缺projectId测试选择器已修正，产品无适配改动。
- [x] 构建后冻结实现完整Node500文件5037项通过、10既有条件跳过188.70s；类型/构建通过，原7文件31桌面场景通过。无UI/CSS、Native性能、内核实现改动，相关平台边界明确记录。
- [x] 独立核心/模型/夹具增量均复核无新增P0/P1/P2；生成bundle两种变异在两家族4断言正确失败后原字节恢复，恢复6桌面通过；永久挂起IPC/坏尾日志纯内存探针确认2000ms后仍救援，无真实OS信号。
- [x] 10次分步提交以b3a8fc8f no-ff合本地main，合并树与分支一致；main类型/重建、163项及17真实Electron通过，仅清理已合并干净worktree，保留分支/外部证据。F14其余全部适用变化及总goal继续。

计划自查：Task1–4覆盖所有设计要求；实际路径已盘点，测试绝不使用正式CLI账号/配置/数据，不修改共享process-tree较强语义。
