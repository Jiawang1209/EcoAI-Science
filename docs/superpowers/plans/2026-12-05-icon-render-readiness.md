# Icon render readiness implementation plan

> Execute inline with superpowers:executing-plans, TDD, verification and independent review before local main integration.

**Goal:** Make full EcoAI icon generation await the embedded raster and paint so it preserves the leaf mark.

**Architecture:** Decode the complete SVG through one HTMLImageElement, wait two animation frames, then use the existing Electron capture/resize and ICO/tray pipeline. Existing accepted brand files stay untouched.

**Tech Stack:** Electron BrowserWindow/nativeImage, SVG/PNG/ICO, Vitest, private copied fixtures and SHA256 identities.

- [x] Read current/fixed generator and resource consumers; preserve external f14bu/branch-icon blank PNG and accepted image comparison. Source reference is fixed f8f0caab. Create independent codex/icon-render-resource-readiness from audit-plan467e9abb; the plan-only parent is included, not product work from another feature.
- [x] Add tests/scripts/icon-generator.test.ts: real Electron exact script copy in private profile, full-generation foreground/dimensions/ICO and windows-only stale-ICO reconstruction with other file identity. Run npx vitest run --project node --pool=forks --maxWorkers=2 tests/scripts/icon-generator.test.ts; the first two ordinary Vitest baselines passed and are preserved as timing counterevidence, not called red. The exact independent fixture with a green-foreground assertion then failed with zero green pixels, while windows-only remained byte-equal. That real integration failure is the red oracle.
- [x] In render(), make the SVG a data:image/svg+xml;base64 HTML img with display:block, await document.images decode and two requestAnimationFrame callbacks before capture. Preserve the SVG/output structure and other modes. Repeat the actual tests to green; no source/test edits while checks are live.
- [x] Run exact external fixture from this branch, inspect generated versus accepted pixels and full/tray/ICO identity; preserve accepted originals and all failure evidence. Run existing Windows-branding tests, typecheck, credential guard and full build.
- [x] Fresh readonly premerge review, resolve blockers, locally merge and repeat actual generator tests/fixture plus checks on main. Product UI/runtime unchanged; do not claim new installed/native-platform/packaged-upgrade acceptance.
- [ ] Update only make-icon source SHA/partial generator evidence in canonical, preserve other900 rows and81 pending plus older acceptance fields. Keep the19-resource audit deferred, reattach audit, archive feature with branch retained; no push/release.
