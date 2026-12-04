# Bot pipeline recovery plan

**Goal:** Preserve never-started pipeline Bot stages across restart without weakening explicit recovery or unknown-effect protection.

- [x] Add real private Team JSON round-trip recovery tests for pending check/analyze/review and claimed/in_progress controls.
- [x] Drive the public resume tool through a new scheduler: no dispatch while interrupted, exactly one current attempt after explicit resume, prior receipts unchanged; record hashes and owned-root cleanup.
- [x] Commit red tests, minimally restore the reference pending guard, run targeted and relevant regressions, types/build/credential checks.
- [x] Independent read-only review, document exact scope/limits, commit implementation and acceptance separately.
- [x] Local main merge/tree check and appropriate main acceptance. Complete remaining source matrix continues under the active goal.
