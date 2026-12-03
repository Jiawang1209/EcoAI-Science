# F14n PowerShell Terminal Control Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans in this authorized isolated worktree.

**Goal:** PowerShell follows the same explicit terminal handoff and receipt contract as existing shells.
**Architecture:** Shared program-name normalization and Shell predicate in control, PowerShell-specific command/directory producers with existing OSC parser and unchanged ownership barriers.
**Tech Stack:** TypeScript, Vitest, xterm headless, node-pty, Electron.

- [x] Inspect fixed reference/current code/official PowerShell documentation; 34 baseline tests; record grant gap and unavailable local engine.
- [x] Add PowerShell paths/prompts/grant/CLI/directory/execution/late permission/input/token cases and watch meaningful failures.
- [x] Minimal commands/control updates preserving brand/protocol/guards; relevant real PTY regression and type/build, multiple commits.
- [x] Independent review and appropriate desktop integration; retain platform limitations, docs/history/ledger, local main merge/repeat acceptance. Full parity goal stays active.

进度：b9bdcc74，取得官方PS7.7便携引擎并校验SHA后，真实9engine+1PS PTY及其他终端共62项通过；Base64/return/parse与长提示软换行修复、独立48项复核通过，类型重建通过，完整Node/UI接入真实引擎运行中，桌面/main待验。WinPS5.1/ConPTY尚未实跑。

最终补齐自动回复直通及严格白名单，真实Workbench引擎租约保持、人输入才接回。11文件80项/独立64项通过；完整Node/UI显式接入私有真实PS引擎，773文件7575项通过、10既有条件跳过，222.24s；最终14项桌面2.5m通过，类型/完整重建通过，待main复验。早期62/7558记录为中间版本。

最终：7次提交以2f160699合本地main，树f1eed483一致；main真实80项17.34s、7关键桌面1.1m、类型/完整构建/index均通过。owned工具根及测试根已清理，保留分支与外部证据。F14n关闭，其他F14及goal继续。
