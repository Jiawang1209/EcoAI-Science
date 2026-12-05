# Restored team usage coverage implementation plan

> **For agentic workers:** execute sequentially with review checkpoints; independent review before merge.

**Goal:** restored epoch0 members with earlier turns retain explicit unknown historical coverage.
**Architecture:** call existing markUsageHistoryLegacy at Native restoration; keep v2 four-field semantics and budget unchanged.
**Tech Stack:** TypeScript, Vitest, real Native/Pi, Node NDJSON, isolated Electron/Playwright.

- [x] Baseline: `npx vitest run tests/orchestration/agent-usage-totals.test.ts` — 14 pass.
- [ ] Add `tests/runtime/restored-team-usage.test.ts`: private persisted team/current; real Native public overview; old team/bot, fresh member, existing ledger; restart and later new epoch. Run before implementation and retain expected legacyHistory failure.
- [ ] Add `e2e/restored-team-usage.spec.ts`: real public subscribe after persisted old metadata, public legacy/partial fields, real restart idempotence; source/input hashes and zero extra HTTP. Build and run red before production edit.
- [ ] In `src/runtime/native.ts` expand idle/turns>0 block: `if(child.epoch===0) orchestration.store.markUsageHistoryLegacy(child.id)` before existing update. Run both test groups green.
- [ ] Run related usage/store/UI/recovery tests, `npm run typecheck`, `npm run build`, `npm run security:check`; independent source/test review.
- [ ] Commit acceptance; merge local main; repeat relevant tests/build/desktop on actual main, save exact results, commit final receipt and archive feature checkout. Keep overall catchup active.
