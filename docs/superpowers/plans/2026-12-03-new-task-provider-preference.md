# F14m New Task Provider Preference Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans in the authorized worktree, one task at a time.

**Goal:** New tasks follow the latest accepted explicit provider intent across restarts without changing existing sessions.
**Architecture:** Nonsecret setting + intent/credential generations in backend; stable catalog ordering and frontend request generations.
**Tech Stack:** TypeScript, SQLite, Vitest, Electron Playwright.

- [x] Inspect actual fixed reference and current backend/UI, 17 baseline tests; record scoped design and existing-session boundaries.
- [x] Add backend intent/persistence/failure/deletion/order tests and UI late catalog tests; run and commit verified red cases.
- [x] Implement minimal backend/settings/UI changes, retain strong credential/catalog/session behavior; run relevant tests/type/build and commit in steps.
- [x] Independent review and real desktop/new task requests; appropriate broad regression, evidence/history/ledger, local main merge and repeat acceptance. Full goal remains active.

进度：8126cc1b，81相关项/类型构建、9真实桌面25.1s通过；独立4文件61项复核四项问题关闭。完整Node/UI运行中，main尚未合并；见F14m验收报告。

分支验收：完整768文件7530项Node/UI通过（10既有条件跳过，214.21s）；9真实桌面/81相关项/类型构建及独立61项通过，待本地main复验。

最终：da8d1918合本地main，树7e0bddb4一致；main81项/9真实桌面25.2s/类型重建/index通过。保留分支和外部证据，原生归档随后处理，其余F14及goal active。
