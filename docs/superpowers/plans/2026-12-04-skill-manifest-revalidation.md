# Skill manifest revalidation plan

**Goal:** Establish and close any skill-preview ownership gap after catalog discovery while retaining stronger local guards.

**Architecture:** Test real SDK discovery and filesystem replacement through public Workbench methods. If a gap exists, reuse the existing owned-manifest check after discovery rather than duplicate or weaken it.

**Tech stack:** TypeScript, Vitest, existing Pi skill catalog and local temporary filesystem.

- [x] Add `tests/workbench/skill-manifest-revalidation.test.ts` with a partial SDK wrapper that runs real discovery then a controlled directory replacement; keep all data under one private root.
- [x] Verify root/ancestor replacement effects through file read/list APIs, static/leaf link guards and normal/legacy compatibility; preserve red or already-safe evidence outside the checkout.
- [x] Commit test contracts separately. If needed, minimally update `src/workbench/backend.ts` and rerun targeted tests with before/after hashes and cleanup evidence.
- [x] Run relevant existing skill/Workbench/UI regressions, typecheck/build/credential checks; commit implementation separately if changed.
- [x] Independent read-only review and resolve actionable findings.
- [x] Write `docs/reviews/2026-12-04-catchup-f14w-skill-manifest-revalidation.md`, update history and remaining source matrix with the actual classification.
- [ ] Verify clean feature/main, merge locally under the standing authorization and save appropriate main acceptance.
- [ ] Continue the complete remaining functionality/source audit; no push/release/installed-App replacement.
