# Bot contract delivery implementation plan

**Goal:** Preserve authoritative host receipts and accepted deliverable references in Bot result delivery and recovery.

**Architecture:** Align BotRuntimeBridge with the existing member result; extend the shared artifact verifier with structured path candidates; reuse existing Workspace/remote existence checks and durable outbox deduplication.

**Tech stack:** TypeScript, Vitest, SQLite, existing Native/Pi runtime and localhost deterministic inference.

## 1. Red contracts

- [ ] Extend `tests/bot/delivery-artifacts.test.ts` with structured path scope/type/existence/duplicate/special-name/remote cases.
- [ ] Add `tests/workbench/bot-result-receipts.test.ts` for authoritative summaries, accepted-only structured paths, missing member context, and idempotent persisted receipt recovery.
- [ ] Extend actual `tests/workbench/bot-contract.test.ts` and `bot-science-acceptance.test.ts` to verify SQLite result summaries/artifacts from real host receipts, preserving cancellation and independent numeric rejection assertions.
- [ ] Run before production edits, retain red evidence externally and commit test changes separately.

## 2. Implementation

- [ ] Update `src/bot/runtime.ts` result event to reuse the existing member result type.
- [ ] Extend `src/bot/context.ts` to accept structured paths through the existing guard and deduplication; retain default caller behavior.
- [ ] Update `src/workbench/backend.ts` result callback and recovery to carry receipt and verify accepted deliverables.
- [ ] Run unit and actual local-runtime tests, appropriate neighboring Bot/team/Workbench/UI regressions, typecheck/build and credential checks. Commit coherent changes separately.

## 3. Review and integration

- [ ] Independent read-only review; resolve actionable findings with regression evidence.
- [ ] Update history, remaining matrix and `docs/reviews/2026-12-04-catchup-f14v-bot-contract-delivery.md` with actual results and boundaries.
- [ ] Verify clean feature/main and merge locally under existing authorization; run appropriate main acceptance and record its receipt.
- [ ] Continue remaining functionality/source audit. No push/release/installed-App replacement.
