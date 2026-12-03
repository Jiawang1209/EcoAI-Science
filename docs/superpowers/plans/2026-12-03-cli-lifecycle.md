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

- [x] 专用cli-lifecycle假CLI与6项真实Electron场景16.7秒通过：原UI/IPC、连续输出/无重叠、两种resume及实际模型参数、停止/中断撤销、嵌套进程组PID退出。账本/thread_id持久化另由既有CLI场景回归。外部desktop-lifecycle-protocol保留截图/PIDJSON；前批次暴露错误tab定位/缺projectId的测试选择器，已按实际临时会话协议修正，不改产品来适配测试。
- [ ] 完整`--project node --maxWorkers=3`及类型/构建；实际CLI与现有cli-agent/codex/终端桥接相关文件回归。仅当实现涉及UI/内核/Native性能路径时追加对应检查，保持原门槛。
- [x] 独立三轮审查，模型清理失败、并发模型提交及既存旧thread回写均先红后绿，最终复审107项CLI通过，无新增P0/P1/P2；E2E夹具另行复核。
- [ ] 文档/多次提交后no-ff合本地main、核对树并定向与真实桌面复验，仅清理本轮已合并干净worktree。继续F14其余全部适用变化，总goal保持active。

计划自查：Task1–4覆盖所有设计要求；实际路径已盘点，测试绝不使用正式CLI账号/配置/数据，不修改共享process-tree较强语义。
