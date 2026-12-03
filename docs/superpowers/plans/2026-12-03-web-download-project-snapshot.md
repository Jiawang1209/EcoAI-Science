# Web Download Project Snapshot Implementation Plan

> **For agentic workers:** Inline superpowers:executing-plans; independent read-only reviewer only.

**Goal:** Every web download retains its starting project identity through navigation and completion/failure.
**Architecture:** Capture immutable projectId next to existing URL capture inside will-download; done uses that local only.
**Tech Stack:** TypeScript, Electron DownloadItem, Playwright, localhost HTTP, readonly SQLite.

- [ ] Baseline build + `npx vitest run --project node tests/electron/网页地址门.test.ts --maxWorkers=1`.
- [ ] Create `e2e/web-download-project.spec.ts`: real slow HTTP body gated by test, private two project sessions via createTask IPC, observe real will-download, open another project context, release/abort then inspect exact runs.project_id/file. Include A→B, A→undefined, undefined→B, cancelled A→B; verify meaningful red before implementation.
- [ ] `src/electron/web-preview.ts`: add `const 下载项目 = 上次项目` beside 来源; replace both reads in spread with 下载项目. Build/type/pure address tests then rerun real four-case scenario; source only two-line diff. Commit tests and production independently.
- [ ] Run appropriate original web-preview scenarios (download ledger/no-project/permissions/navigation/file guard), independent review and fixture cleanup review, preserve first failures.
- [ ] Update report/history/ledger/masterplan, commit; merge local main --no-ff with tree equality, repeat tests/type/build/index and real desktop download cases. No push/release, all goal remains active.
