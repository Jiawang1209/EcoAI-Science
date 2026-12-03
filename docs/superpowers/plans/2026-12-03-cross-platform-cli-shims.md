# Cross-platform CLI Shims Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans inline in the authorized isolated worktree; reviewer only for independent review.

**Goal:** Desktop CLI shim directory is a valid leading PATH entry on every platform, preserving EcoAI/dawn aliases.
**Architecture:** Use node:path.delimiter in existing DesktopCliHost; no helper abstraction, identity, protocol or global configuration changes.
**Tech Stack:** Node path/net/fs/child_process, TypeScript, Vitest, Electron.

- [x] Baseline: `npx vitest run --project node tests/cli tests/electron/login-shell-path.test.ts --maxWorkers=1`.
- [x] Add `tests/cli/desktop-environment.test.ts`: hoisted node:path delimiter fixture and real private Host lifecycle, assert `env.PATH === root + separator + inherited`; ';' Windows inherited drive paths must fail before fix. Include native actual shell invocation of both aliases and Windows file-generation fixture. Keep every owned root cleanup in finally and restore env/mocks.
- [x] Observe red: `npx vitest run --project node tests/cli/desktop-environment.test.ts --maxWorkers=1` and save external red.log; distinguish meaningful delimiter failure from fixture defects.
- [x] Production `src/cli/desktop-host.ts`: import `delimiter` from node:path; replace `this.root + ':' + ...` with `this.root + delimiter + ...`; no other production changes. Relevant command then typecheck/build must pass; commit tests and fix separately.
- [x] Request independent review with base 08e3e84a and final SHA. Run CLI/LoginShell tests and actual desktop terminal assistance/history scenarios serially, preserve failure logs and platform limitations.
- [x] Update development history/remaining ledger/master plan/report, commit; merge local main with --no-ff, verify tree equality, repeat relevant tests/type/build/index/desktop and record acceptance. Retain branch and concise external evidence; archive managed worktree when next one ready. Goal active, no push/release.

基线14文件175项53.70s通过；新4例先2FAIL/2PASS，两个失败均明确为Windows分号期望与冒号实际不符。原生双别名真实执行已通过。生产仅两行diff，回归/类型/构建执行中。

最终179相邻项/类型重建、6真实桌面1.1m通过；独立21项与测试盘符P2修正闭合，生产仅两行。待main合并/复验。

5次提交以44ec595e合本地main，树946ed2ba与分支2afb4804一致；main179项43.11s、类型/完整重建/index及2真实桌面9.7s通过。保留分支和外部证据，F14o关闭，其余全池/goal继续。
