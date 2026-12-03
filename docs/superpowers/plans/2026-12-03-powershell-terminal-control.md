# F14n PowerShell Terminal Control Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans in this authorized isolated worktree.

**Goal:** PowerShell follows the same explicit terminal handoff and receipt contract as existing shells.
**Architecture:** Shared program-name normalization and Shell predicate in control, PowerShell-specific command/directory producers with existing OSC parser and unchanged ownership barriers.
**Tech Stack:** TypeScript, Vitest, xterm headless, node-pty, Electron.

- [x] Inspect fixed reference/current code/official PowerShell documentation; 34 baseline tests; record grant gap and unavailable local engine.
- [ ] Add PowerShell paths/prompts/grant/CLI/directory/execution/late permission/input/token cases and watch meaningful failures.
- [ ] Minimal commands/control updates preserving brand/protocol/guards; relevant real PTY regression and type/build, multiple commits.
- [ ] Independent review and appropriate desktop integration; retain platform limitations, docs/history/ledger, local main merge/repeat acceptance. Full parity goal stays active.
