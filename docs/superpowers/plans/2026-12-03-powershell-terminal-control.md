# F14n PowerShell Terminal Control Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans in this authorized isolated worktree.

**Goal:** PowerShell follows the same explicit terminal handoff and receipt contract as existing shells.
**Architecture:** Shared program-name normalization and Shell predicate in control, PowerShell-specific command/directory producers with existing OSC parser and unchanged ownership barriers.
**Tech Stack:** TypeScript, Vitest, xterm headless, node-pty, Electron.

- [x] Inspect fixed reference/current code/official PowerShell documentation; 34 baseline tests; record grant gap and unavailable local engine.
- [x] Add PowerShell paths/prompts/grant/CLI/directory/execution/late permission/input/token cases and watch meaningful failures.
- [x] Minimal commands/control updates preserving brand/protocol/guards; relevant real PTY regression and type/build, multiple commits.
- [ ] Independent review and appropriate desktop integration; retain platform limitations, docs/history/ledger, local main merge/repeat acceptance. Full parity goal stays active.

进度：b9bdcc74，取得官方PS7.7便携引擎并校验SHA后，真实9engine+1PS PTY及其他终端共62项通过；Base64/return/parse与长提示软换行修复、独立48项复核通过，类型重建通过，完整Node/UI接入真实引擎运行中，桌面/main待验。WinPS5.1/ConPTY尚未实跑。
