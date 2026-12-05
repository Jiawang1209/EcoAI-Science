# Clean test entry build

F14bs follows main 3c500a84 and fixed DAWN f8f0caab. The goal is deterministic compilation before tests that launch the actual child entry, including a freshly checked-out repository. Product runtime, branding, dependency versions and published artifacts are unchanged.

## Evidence and design

An isolated managed codex/clean-test-entry-build worktree has linked installed dependencies and no dist. The existing science-pipeline integration selects pass/revise/blocked and fails all three at its explicit missing-child assertion through npm test. The same direct Vitest entry is separately checked. Model requests would use localhost fixtures and synthetic CSVs; no formal App profile, credentials or research files are used. Other integration suites self-build, so this is not evidence that every full CI invocation always fails.

Preferred approach: restore `pretest: npm run build:electron`, as in the fixed reference, and replace CI's direct `npx vitest run` with `npm test --`. Existing project matrix, forks, worker cap, timeout, pipefail, verbose/hanging-process reporters and tee artifact remain. This single lifecycle builds before any workers, fails before tests on build failure, and regenerates stale child artifacts on each public test invocation.

Alternatives: pretest plus an explicit build step before direct CI Vitest is valid but duplicates the lifecycle policy; per-suite beforeAll builds leave ordering and concurrent build hazards. Global Vitest setup would also rebuild low-level direct invocations and hide the public entry contract. No new runtime abstraction or implementation-mirroring test is needed: existing actual-child tests are the regression oracle.

## Acceptance and boundaries

Capture genuine red receipts externally, apply only package.json and CI command changes, then run the exact same selected public command from absent dist. Broaden to all six science-pipeline cases and actual child suites through the CI shell body, using its original diagnostics and a temporary appended suite selector. Prove log/build order and all emitted Electron entries, input hashes and private-root cleanup. Build failure must propagate through npm lifecycle and pipefail, checked in a disposable external fixture with a deliberately failing build command. Run typecheck and credential guard, then build UI and CLI and exercise all three existing actual Electron scientific-pipeline cases.

Review independently before local main integration, revalidate public npm and CI boundaries on main by temporarily moving only its exact accepted Electron output directory to an external backup, restoring the backup in finally if any step fails; alternatively use a clean detached main verification worktree. Do not delete another checkout's dist or claim a clean npm ci dependency installation: dependencies are reused locally. No GitHub workflow is dispatched, no native Linux/Windows runner or external model/scientific accuracy is claimed. No push/release/installed App replacement.
