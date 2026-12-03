# Cross-platform CLI Shims Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans inline in the authorized isolated worktree; reviewer only for independent review.

**Goal:** Desktop CLI shim directory is a valid leading PATH entry on every platform, preserving EcoAI/dawn aliases.
**Architecture:** Use node:path.delimiter in existing DesktopCliHost; no helper abstraction, identity, protocol or global configuration changes.
**Tech Stack:** Node path/net/fs/child_process, TypeScript, Vitest, Electron.

- [ ] Baseline: `npx vitest run --project node tests/cli tests/electron/login-shell-path.test.ts --maxWorkers=1`.
- [ ] Add `tests/cli/desktop-environment.test.ts`: hoisted node:path delimiter fixture and real private Host lifecycle, assert `env.PATH === root + separator + inherited`; ';' Windows inherited drive paths must fail before fix. Include native actual shell invocation of both aliases and Windows file-generation fixture. Keep every owned root cleanup in finally and restore env/mocks.
- [ ] Observe red: `npx vitest run --project node tests/cli/desktop-environment.test.ts --maxWorkers=1` and save external red.log; distinguish meaningful delimiter failure from fixture defects.
- [ ] Production `src/cli/desktop-host.ts`: import `delimiter` from node:path; replace `this.root + ':' + ...` with `this.root + delimiter + ...`; no other production changes. Relevant command then typecheck/build must pass; commit tests and fix separately.
- [ ] Request independent review with base 08e3e84a and final SHA. Run CLI/LoginShell tests and actual desktop terminal assistance/history scenarios serially, preserve failure logs and platform limitations.
- [ ] Update development history/remaining ledger/master plan/report, commit; merge local main with --no-ff, verify tree equality, repeat relevant tests/type/build/index/desktop and record acceptance. Retain branch and concise external evidence; archive managed worktree when next one ready. Goal active, no push/release.
