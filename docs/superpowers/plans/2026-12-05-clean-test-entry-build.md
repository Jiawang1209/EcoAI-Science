# Clean test entry build implementation plan

> Execute inline with superpowers:executing-plans; use testing, verification and independent review before local integration.

**Goal:** Build the real child entry before public npm/CI test workers on a clean checkout.

**Architecture:** Restore the fixed-reference npm pretest lifecycle and route existing CI diagnostics through the same public entry. Keep source runtime and test behavior unchanged.

**Tech Stack:** npm, esbuild, GitHub Actions YAML, Vitest forks, actual Pi child processes and Electron/Playwright.

- [x] Create managed codex/clean-test-entry-build from 3c500a84, link installed dependencies, verify dist absent. Save full existing/fixed package/CI identities and the canonical 81-row pending baseline externally under f14bs.
- [x] Run existing three selected science-pipeline scenarios with `npm test -- --project node --pool=forks --maxWorkers=2 tests/integration/science-pipeline.test.ts -t 'complete the'`; retain expected missing-entry red evidence and separate direct-Vitest control. No product/test edits while running.
- [x] Add `"pretest": "npm run build:electron"` before test in package.json. In .github/workflows/ci.yml replace only `npx vitest run` with `npm test --`, adding a short lifecycle explanation. No dependency/lock change.
- [x] Repeat the selected public command from absent dist: three green selected cases; other three are deliberately excluded only in this narrow red/green comparison. Move only this worktree's generated dist into the owned external evidence area before the clean CI reproduction.
- [x] Parse actual CI YAML, substitute node matrix token, append existing science-pipeline/subagent-child/child-resources suite paths and an external JSON reporter. Execute its bash body with pipefail and original reporters/logging; all selected suite cases must run without exclusions. Verify generated entry bytes, build-before-test log and private-root cleanup; test deliberate build failure in an external fixture.
- [x] Run typecheck, credential scan, full build and all three e2e/science-pipeline.spec.ts cases in a private environment. Record real process exits and representative screenshot. Commit implementation and evidence docs separately as appropriate.
- [ ] Fresh independent readonly premerge review; locally merge to main only after no blockers. Revalidate npm and CI from an absent main dist/electron with exact-directory backup/restore or a detached main verification checkout; run main desktop cases and checks on matching source/build bytes.
- [ ] Attach bootstrap-specific acceptance to package/CI queue rows, updating their SHA while preserving all other rows and prior acceptance fields. The broader package scripts and full hosted matrix are not accepted by this slice; keep these two rows pending with the other 79 non-source records until their remaining scope is reviewed. Attach audit and archive feature only after verified local integration; retain branch, no push/release.
