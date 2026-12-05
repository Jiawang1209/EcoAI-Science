# Packaged smoke keychain implementation plan

> Execute inline with superpowers:executing-plans. Use TDD and requesting-code-review before local main merge.

**Goal:** Restore the fixed-reference simulated-keychain option and current-home navigation in the public macOS packaged smoke entry.

**Architecture:** Preserve the public script and all EcoAI checks; add one conditional launch argument. Test its actual computed launch request, then exercise the real packaged app with synthetic/private fixtures.

**Tech Stack:** Node, Vitest, Playwright/Electron, electron-builder, codesign, private localhost model service.

- [x] Verify main/queue d66ee304, inspect fixed/current full smoke scripts and surrounding packaging inputs. Create managed codex/packaged-smoke-keychain-isolation and link installed dependencies. The 19-file packaging selection is only a deferred preflight, not accepted scope.
- [x] Add tests/scripts/packaged-launch.test.ts: dynamically import the actual entry, intercept launch before starting Electron, stub subprocess probes and localhost service, use real private filesystem paths. Cases: opt-in 1, unset, 0. Run npx vitest run --project node --pool=forks --maxWorkers=2 tests/scripts/packaged-launch.test.ts; expect one opt-in failure and two passing controls on macOS.
- [x] Restore only `...(process.platform === "darwin" && process.env.DAWN_PACKAGED_MOCK_KEYCHAIN === "1" ? ["--use-mock-keychain"] : [])` in the launch args. Repeat the exact test, then add existing Windows PE branding and packaged onboarding preflight tests. No tests/source edits while checks are running.
- [x] Run typecheck, secret guard and full build. Build an arm64 native package from unchanged accepted runtime inputs into a fresh owned external output directory via electron-builder --dir --mac --arm64 --publish never, retaining source/build fingerprints. Do not use checkout release outputs or installed applications.
- [x] Preserve the first actual private-package run: live mock switch/normal exit and CLI/native probes pass, 3 smoke checks pass and 4 fail due to ambiguous app-shell and missing home navigation.
- [x] Select .app-shell:not([hidden]), wait for a visible shell after task reload, click the actual home Enter Workbench button when present and assert home absent before selecting the sidebar session. Keep seven original checks and rerun the exact public entry using the unchanged signed package.
- [x] Run the public smoke with DAWN_PACKAGED_BIN pointing to the owned package and DAWN_PACKAGED_MOCK_KEYCHAIN=1. A passive external launch observer checks the requested/live switch, private profile, packaged identity and normal exit; preserve 7 smoke checks, package-only CLI and native probe logs, screenshot and cleanup proof. Use mock keychain before launch, never try the old unsafe launch to create red evidence.
- [x] Run scripts/test-installation-onboarding.mjs against a private clone of that owned package with external evidence. Verify signature/source identity preservation, all normal closes and private-root cleanup; read representative screenshot.
- [ ] Fresh independent readonly review; locally merge after no blockers. Repeat actual entry tests, public packaged smoke and checks on main, proving compiled runtime/source identity of the owned package and live main tests. No hosted CI/native other-platform claim.
- [ ] Attach partial smoke acceptance/new SHA only to scripts/test-packaged.mjs in canonical, preserving all other 900 rows, 3 accepted statuses, existing acceptance fields and 81 pending. Reattach audit, archive feature with branch retained, goal active and no push/release.
