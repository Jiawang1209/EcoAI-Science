# PDF Research Parity Implementation Plan

**Goal:** Deliver the PDF research reader/library workflow from DAWN 1.1.0 while retaining EcoAI behavior.
**Architecture:** Apply the pinned reference production/test delta with three-way merges, review each conflict, and verify consumers. No main build or installed app changes.
**Execution:** Inline execution; independent reviewer before merge.

- [x] Baseline: run existing selection protocol/state tests on clean feature branch.
- [x] Red: assert new PDF operations and PDF quote source acceptance against existing protocol exports; retain wrong-scope and bounds rejections.
- [x] Port `git diff 0d23d417 5c73c500 -- src scripts tests e2e skills docs/PDF_READING.md`; resolve against EcoAI ownership/brand fixes. Import only PDF-related fixes from 6912b44e; never copy upstream release version or prior verification claims.
- [x] Run feature tests by files named pdf/reading/library/literature, plus affected protocol/events/selection/backend consumers. Resolve concrete failures without weakening assertions.
- [x] Run typecheck, security scan and complete build in feature tree, then full Node/UI tests and relevant actual Electron flows with private fixtures. Save commands, outputs and exit states outside repository.
- [x] Independent review; resolve substantive findings and rerun relevant checks.
- [x] Commit implementation and actual evidence report; fast-forward clean local main after verifying its expected HEAD. Compare protected main dist hashes and rerun targeted checks against merged source from feature tree.
- [x] Keep feature branch as history, remove only self-owned test roots/build tree when safe. Move to separate branch for next feature; retain the shared isolated worktree until final acceptance.
