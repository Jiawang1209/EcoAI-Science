# ACP Short Private Socket Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans inline; independent read-only reviewer only.

**Goal:** Long UTF8 runtime roots support distinct authenticated ACP sockets, and owned fallback directories clean up exactly once when drained.
**Architecture:** Local byte-length guard and exclusive private fallback; existing close API gains an idempotence flag and empty-directory cleanup callback. Preserve authentication, active client drain and public wire identity.
**Tech Stack:** TypeScript, Node Unix sockets/fs, real MCP stdio transport, Vitest, Electron.

- [x] Inspect reference/current gateway; existing gateway6PASS; actual owned OS probe records long126-byte paths failing EADDRINUSE.
- [x] Add `tests/acp/gateway-paths.test.ts` with real MCP at long ASCII/UTF8/long TMPDIR, exact103 byte boundary/modes/isolation, close-once/active client drain, listen-error and unexpected-file retention. Run `npx vitest run --project node tests/acp/gateway-paths.test.ts --maxWorkers=1`, preserve genuine red and fixture defects separately.
- [x] `src/acp/gateway.ts`: import mkdtempSync/rmdirSync; mutable directory+owned fallback if Buffer.byteLength(网关地址(...))>103 on POSIX; empty rmdir cleanup helper, error and close callback; one close flag. No API/protocol/branding rewrite. Repeat new+existing gateway and nearby ACP tests, typecheck/build; commit tests and implementation separately.
- [x] Read-only independent review and true desktop ACP/queue/exit scenarios serially. Save diagnostic evidence and limitations, no snapshot updates.
- [x] Update report/history/remaining ledger/masterplan; merge localmain --no-ff with tree equality and appropriate main test/type/build/index/desktop repeat. Keep branches/external logs and clean only owned roots/managed archived worktrees; full goal active.

115项/类型重建、独立14项通过；首4ACP桌面通过，2旧队列因重复data-phase定位失败，修唯一行且保持全部进程/预算/计数断言后2项9.9s通过，共6不同桌面，独立静态复核通过。5次提交待main验收，其余总goal继续。

5次提交以b13b29f3合本地main，树0ba16785与分支074192d1一致；main115项26.42s、类型/完整重建/index及4真实桌面14.6s通过，包含真实ACP工具父账与两类队列退出/四Pi子进程。保留分支/外部证据，F14r关闭，Jupyter和全余池/goal继续。
