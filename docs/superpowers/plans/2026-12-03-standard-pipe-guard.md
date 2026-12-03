# Standard Pipe Guard Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans inline; independent review only is delegated.

**Goal:** Closed launcher stdout/stderr never become an application error; unrelated errors preserve their policy.
**Architecture:** Minimal typed error-emitter guard installed before first startup log, reporting each stream once through existing file logger.
**Tech Stack:** TypeScript, Node streams/events/IPC, Vitest, Electron/Playwright.

- [x] Build unmodified baseline and run existing exit-diagnostics tests; add `e2e/standard-pipes.spec.ts`, close real parent stdout/stderr, trigger logging, assert no captured error boxes; record actual red before production edit.
- [x] Add `tests/electron/standard-pipes.test.ts`: real EventEmitters for once-per-stream and original error identity/cleanup, plus real Node subprocess closed OS pipes with IPC liveness. Run and observe missing function red.
- [x] Add `src/electron/standard-pipes.ts` typed StandardPipe with on/off; `guardStandardPipes` returns removal closure, throws non-EPIPE, reports first EPIPE once per stream. In `src/electron/main.ts` import and call `guardStandardPipes(process.stdout,process.stderr,stream=>启动日志(...))` before first startup log. Keep global exception policy unchanged. Commit test and implementation separately.
- [x] Run new/neighbor tests, typecheck/full build; rerun true closed-pipe Electron plus shutdown/terminal lifecycle serially, verify continued actual mock conversation, saved history and normal exit; preserve failed evidence, no snapshots updated.
- [x] Independent read-only review, fix verified findings with counterexamples; docs/history/ledger/master plan then feature commit; merge local main, tree comparison and appropriate test/type/build/index/desktop repeat. Preserve branch/external evidence and archive worktree later. Whole goal active.

实际进展：首console探针未证明OS错误，raw callback双EPIPE且缺每流文件通知构成实际红例（旧Electron无错误框）；unit缺模块红例另列。最终31相邻/类型重建、5桌面32.1s及独立7项通过，Node monitor证实无guard原始EPIPE fatal。5次分步提交，待main合并复验。

5次提交以e8342b7e合本地main，树376368df与分支220565af一致；main31项、类型/完整重建/index及3真实桌面24.3s通过（含真实双管道关闭/继续对话/重启和两类双终端退出）。保留分支/外部证据，F14p关闭，全池和goal active。
