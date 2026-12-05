# File-browser memory recovery plan

**Goal:** Prevent corrupt remembered paths from reaching file IPC while retaining EcoAI path/owner enhancements.

**Architecture:** Add the reference C0 rejection to the existing platform-aware field predicate; source/test changes remain on the isolated feature branch.

**Tech Stack:** TypeScript, Vitest/jsdom, Electron, Playwright, private localStorage and loopback SSH.

- [x] Inspect fixed reference, 8bdf8225 blame, cleaner, App restore consumer and directory fallback; record design and branch.
- [x] Establish existing unit baseline and build unchanged product. Add 32-character field regression and a passive actual-IPC desktop regression, retain positive path/owner/fixture-file controls.
- [x] Observe red units and red Electron against unchanged implementation, save failure identities and private-root cleanup. Do not edit source/test while checks run.
- [x] Restore C0 guard, run selected units, typecheck, full build and credential scan; run all actual file-navigation cases without name exclusions and inspect screenshots/IPC receipts.
- [x] Verify input/build identity and independent read-only review; corrected historical attribution using the actual parent/original source. Commit incrementally; local merge and main acceptance follow.
- [x] Revalidated original unit/desktop/build checks on main. Candidate updates only file-memory source/SHA, other 36 sources remain deferred. Canonical backup/replacement follows the final documentation commit.
- [x] Reattached and rebuilt audit workspace; managed archive is confirmed archived_worktree, feature path/Git worktree removed and branch b1c92a36 retained. Overall catch-up goal stays active. Canonical backup/replacement is the post-documentation-commit final step, with terminal receipt in external final-state.json.
