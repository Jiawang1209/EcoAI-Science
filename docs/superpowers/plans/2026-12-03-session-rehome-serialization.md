# F14l Session Rehome Serialization Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement task-by-task in this authorized dedicated worktree.

**Goal:** Same-session directory changes preserve history and runtime ownership in request order.
**Architecture:** Per-session Promise tail around the existing rehome operation; read records only after predecessors settle, clear only the current tail, enforce existing shutdown admission.
**Tech Stack:** TypeScript, Vitest, SQLite, Node filesystem, Electron Playwright.

- [x] 核对固定参考和当前生命周期；2文件43项基线通过，设计自查完成。
- [x] 新建tests/session/rehome-serialization.test.ts；用私有真实文件和可控runtime复现并发/失败/跨会话/关闭准入，运行并保留红灯，单独提交。
- [x] 最小修改src/session/manager.ts，队列和准入守卫；运行新例/相邻测试、类型/完整构建，分次提交。
- [x] 独立审查、适当真实桌面/回归；报告/历史/差距台账更新，本地main合并复验。其余goal保持active。

分支验证：116项/7UI/类型构建、10不同桌面通过；独立12项及公开backend并发实验/审查通过，待main复验。生产仅13行，桌面fixture三次错误原证据保留。

最终：56b87581合本地main，树365bcd45一致；main123项/10桌面22.6s/类型重建/index通过。分支证据保留，原生归档随后；新任务provider偏好与全goal继续。
