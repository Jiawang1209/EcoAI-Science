# Remaining runtime and UI consumer checkpoint

**Goal:** Verify the remaining 36 product-source differences against fixed DAWN f8f0caab, preserving EcoAI behavior and identifying real gaps rather than copying formatting or branding.

**Architecture:** Reuse codex/remaining-source-audit for this read-only checkpoint. All 35 present files and one reference-only absence match accepted 7bb06cb0; no product changes are planned. Source and literal-edge identities, build-entry/CSS asset dependencies, selected unit and actual desktop behavior provide separate evidence. A real gap requires a new feature branch.

**Tech Stack:** TypeScript, React, Vitest, Electron/Playwright, private SQLite/localStorage, local HTTP/MCP and fake update feed/installer.

- [x] Verify current/fixed SHA and full-file/absence continuity for 36 records, inspect 53 hunks and current affected implementations. Fixed-reference Git grep finds no literal import of orchestration-advice-copy and its exports only in that file; the active automatic-planning UI is a different, tested path.
- [ ] Run the 42 files in external unit-specs.json; inspect 744-entry emitted runtime literal edges, explicit preload build entry/CSS import, and decode the EcoAI tray asset. No claim that all exports or computed imports run.
- [ ] Run all 17 desktop specs without name exclusions, including actual collaboration/receipt/usage and arrangement, legacy skills, environment/onboarding, model observation, local MCP cards and fake-feed real download. Fake installation only; formal App settings/credentials/research data and external model accounts are not test material.
- [ ] Keep per-phase evidence outside the repository; preserve and restore the four hardcoded legacy skill screenshots. Verify cached build/input identity, real exits, roots/fixtures, and representative screenshots. Product build reused only if bytes/inputs remain accepted and unchanged.
- [ ] Independently review, commit audit documents, merge locally, revalidate the same groups on main. Keep the reference-only unused helper in a distinct reviewed-absence category, not a fake runtime consumer; only update accepted rows after main gates.
- [ ] Back up/replace canonical after final docs, retain the non-source packaging/scripts/public-entry queue and overall active goal. No push, release or installed-App replacement.
