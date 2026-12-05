# F14bd Implementation Plan

> Execute under superpowers:executing-plans in this isolated worktree. Standing authorization covers local integration; no repeated approval request.

**Goal:** A concurrently replaced delivery copy cannot block report organization.
**Architecture:** Add nonblocking fd open to existing same-fd file/SHA validation; use actual bounded child-process FIFO regression and existing private Electron harness.
**Tech Stack:** TypeScript, Node fs/child_process, Vitest, Playwright/Electron.

- [x] Reproduce actual normal/FIFO behavior in owned child process; save failure and fixture error separately.
- [x] Add fixture worker and regression in tests/delivery; run unchanged product and confirm one real timeout failure/normal positive, all children/root finally cleaned. Commit tests separately.
- [x] Add O_NONBLOCK fallback to src/delivery/service.ts copy-validation open. Run regression, all delivery/backend/UI controls, typecheck/full build/security; preserve size/SHA/links/control assertions. Commit minimal fix.
- [x] Add/run actual Electron copy-replacement case plus original analysis-delivery suite; verify report/UI, observed exact open flags and owned physical path, input SHA, cancellation-safe observer restore/cleanup, inspect screenshot. Save logs/records/source-build fingerprints.
- [x] Independent bounded review, acceptance docs, local no-ff main merge, rebuild/main appropriate same controls/runtime acceptance, continuity proof, receipt and worktree archive. Goal/full-source matrix stays active.


Accepted on local main aa46d3ea: matching tree a22c1e70,115 related tests, typecheck/build/security and6 actual desktop cases22.98s passed.6 normal parent exits, no App restart claim. All private roots clean, branch retained, managed feature checkout archived/path absent. Production change remains one copy-validation flag; full parity goal active.
