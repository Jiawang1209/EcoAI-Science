# F14b External CLI Lifecycle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. 继续当前会话及已授权本地main合并流程。

**Goal:** 外部CLI连续轮次真实串行，停止/中断撤销排队调用并按实际资源排空返回。

**Architecture:** owned-process tracker复用本仓进程树；Claude/Codex各自保留协议和生命周期，CliRuntime维护队列/代次/准入。错误或清理超时不发布假成功。

**Tech Stack:** TypeScript、Node child_process、Vitest、现有Electron/Playwright夹具；无新增依赖。

## Task 1: 真实进程红灯

Files: 新增 `tests/runtime/cli/{process-cleanup,runtime-cleanup}.test.ts`。

- [x] `npx vitest run --project node tests/runtime/cli --maxWorkers=2`，6文件80项通过，保存baseline.log。
- [ ] 从固定参考迁入两份真实进程回归；将可能永不返回的旧close/abort/model/stop包在1.5秒Promise.race内，例如`await expect(withDeadline(driver.close())).resolves.toBe('done')`；finally先kill已记录夹具PID，再有界等待close/turn并删除私有临时根。不得靠Vitest超时离开未执行finally的进程。
- [ ] `npx vitest run --project node tests/runtime/cli/process-cleanup.test.ts tests/runtime/cli/runtime-cleanup.test.ts --maxWorkers=1`，保存red-cli.log；预期连续输出/真实PID/撤销断言失败。记录失败分支及清理结果。
- [ ] 将有效红灯回归单独提交。

## Task 2: tracker和driver

Files: 新增 `src/runtime/cli/process.ts`；修改 `src/runtime/cli/{claude,codex}.ts`。

- [ ] tracker监听真实close；stop共享正在进行的清理，运行根调用`killOwnedProcessTree(child)`；已退出根只用`process.kill(-child.pid,'SIGKILL')`。等待close与1000ms期限竞争，timer在finally清理。失败保留可见状态，重试不冒充已排空。
- [ ] 两driver POSIX spawn加入`detached:true`，保存tracker stop；所有stdout/stderr/error/close回调验证`this.child===child`。清理和模型替换等待实际drain，旧进程事件不改新轮次；Codex保留thread_id代次，Claude保留resume及中断结束会话。
- [ ] 运行进程清理测试及全部原driver/models测试，类型检查；有实际失败再修正最小边界。分别提交tracker/driver实现及回归。

## Task 3: 队列、撤销和失败语义

Files: `src/runtime/cli/runtime.ts`，扩展两份cleanup测试及必要新反例文件。

- [ ] Live增加epoch/stopped，调用排队`const run=s.pending?s.pending.then(invoke):invoke(); s.pending=run.finally(()=>s.inFlight--)`；invoke只在原代次有效时调用driver。abort/stop先撤销队列再等待当前driver和pending。
- [ ] 加入并验证重复停止/清理失败不假成功、模型切换等待期间会话停止后拒绝迟到model事件的反例。停止准入和精确Live身份保持，沿用现有UserFacingError/失败通知，无静默回退。
- [ ] 全部CLI、SessionManager及原进程树/Native清理定向通过，类型/构建；分次提交队列与明确修复。

## Task 4: 实际桌面与完整Node

Files: 新增 `e2e/cli-lifecycle.spec.ts`；按实际已有夹具结构放置专用fake CLI；本切片review、总台账、差距追加及唯一DEVELOPMENT_HISTORY。

- [ ] 在夹具自己的providersYaml中指定fake claude/codex；经原UI/IPC连续发话、停止、中断/后续，检查完整输出、账本、只记录的PID全部退出、旧回执不覆盖新轮次。所有故障程序在finally清理，证据仓库外f14b。
- [ ] 完整`--project node --maxWorkers=3`及类型/构建；实际CLI与现有cli-agent/codex/终端桥接相关文件回归。仅当实现涉及UI/内核/Native性能路径时追加对应检查，保持原门槛。
- [ ] 按requesting-code-review做独立只读审查，明确问题先红后绿并复核；报告实际/注入/平台边界。
- [ ] 文档/多次提交后no-ff合本地main、核对树并定向与真实桌面复验，仅清理本轮已合并干净worktree。继续F14其余全部适用变化，总goal保持active。

计划自查：Task1–4覆盖所有设计要求；实际路径已盘点，测试绝不使用正式CLI账号/配置/数据，不修改共享process-tree较强语义。
