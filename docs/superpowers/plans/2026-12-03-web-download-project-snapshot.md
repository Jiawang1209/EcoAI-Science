# Web Download Project Snapshot Implementation Plan

> **For agentic workers:** Inline superpowers:executing-plans; independent read-only reviewer only.

**Goal:** Every web download retains its starting project identity through navigation and completion/failure.
**Architecture:** Capture immutable projectId next to existing URL capture inside will-download; done uses that local only.
**Tech Stack:** TypeScript, Electron DownloadItem, Playwright, localhost HTTP, readonly SQLite.

- [x] Baseline build + `npx vitest run --project node tests/electron/网页地址门.test.ts --maxWorkers=1`.
- [x] Create `e2e/web-download-project.spec.ts`: real slow HTTP body gated by test, private two project sessions via createTask IPC, observe real will-download, open another project context, release/abort then inspect exact runs.project_id/file. Include A→B, A→undefined, undefined→B, cancelled A→B; verify meaningful red before implementation.
- [x] `src/electron/web-preview.ts`: add `const 下载项目 = 上次项目` beside 来源; replace both reads in spread with 下载项目. Build/type/pure address tests then rerun real four-case scenario; source only two-line diff. Commit tests and production independently.
- [x] Run appropriate original web-preview scenarios (download ledger/no-project/permissions/navigation/file guard), independent review and fixture cleanup review, preserve first failures.
- [x] Update report/history/ledger/masterplan, commit; merge local main --no-ff with tree equality, repeat tests/type/build/index and real desktop download cases. No push/release, all goal remains active.

真实四例先全部归属红灯后9.1s通过，地址11项/类型重建通过，独立无待修问题。原id/projectId夹具错误证据保留，未当产品红例；真实web IPC上下文切换非点击。原预览回归/main待验。

原预览6桌面13.8s通过，共10个不同桌面。4次提交待main复验；所有正式App数据与配置保持隔离。

4次提交以b50c6705合本地main，树d0cb8b8c与分支4832e9a1一致；main地址11项、类型/完整重建/index及5真实桌面12.0s（四延迟归属+旧无项目不记）通过。保留分支和外部证据，F14q关闭，ACP/Jupyter与其余全池/goal保持active。
