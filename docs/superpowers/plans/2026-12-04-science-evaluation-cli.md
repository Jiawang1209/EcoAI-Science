# Science evaluation CLI implementation plan

> Execute task by task with tests and a read-only code review before the already authorized local merge.

**Goal:** Restore every public science evaluation command against the fixed DAWN f8f0caab reference.

**Architecture:** Add the absent CLI dependency closure and its evaluation modules. Reuse current production execution, frozen contracts, leases and deterministic mock server; adapt the harness rather than weaken production guards.

**Tech stack:** TypeScript, tsx, Vitest, Pi child processes, localhost HTTP, Electron only for the explicit live API credential host.

## Task 1 — inventory and failing contracts

- [x] Record exact missing dependency closure outside the checkout, inspect public dispatch and credential boundary.
- [x] Add reference evaluation tests and CLI entry/argument smoke checks. Run them before implementation; retain red evidence for missing modules/command.
- [x] Commit design, plan and test contracts separately.

## Task 2 — complete CLI closure

- [x] Add only absent `scripts/evaluate-*`, `research-*`, request gate, steering and handoff fixture dependencies listed in the external closure inventory; add `src/evaluation/*` and the pure mode adviser.
- [x] Add the public npm command, retaining all subcommands, output schemas and explicit live opt-in.
- [x] Typecheck and run isolated evaluation tests serially. Diagnose incompatibilities against existing guards before modifying the harness. Keep failure logs.
- [x] Commit coherent implementation and any independently verified fixes in separate commits.

## Task 3 — actual command validation

- [x] Build the Pi child and run the default full offline command into a unique external evidence directory.
- [x] Run every additional offline dispatch, fixture direct-entry/cancellation, and invalid live arguments with no real configuration or credentials.
- [x] Inspect actual numeric outputs, paired fingerprints, request/usage accounting, drain evidence and source integrity. Run relevant existing production regressions plus typecheck/build/index checks.
- [x] Request independent read-only review and resolve actionable findings; record macOS-only/live-provider limitations.

## Task 4 — local integration

- [x] Write review receipt and update the remaining parity ledger without claiming overall parity.
- [x] Verify the clean feature tree and local main base, merge locally, rerun appropriate main acceptance, record final commit/evidence paths.
- [ ] Move to the next remaining source/functionality slice; no push or release.
