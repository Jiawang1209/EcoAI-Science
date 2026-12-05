# 更新后凭据重填演练 implementation plan

> Use superpowers:executing-plans inline, with a fresh readonly review before local merge.

**Goal:** Current public rehearse:update proves unavailable old ciphertext is detected only after warmup, cannot authorize a task, and can be refilled through current UI and reused after restart.

**Architecture:** thin public dispatcher; scripts/rehearsal-update.mjs owns the packaged clone/private profile and full flow; scripts/rehearsal-update-proof.mjs verifies production startup log order. Optional shared UI afterSave/native shellTimeoutMs retain default consumers. One shared model service, no duplicate simulator.

**Tech Stack:** Node22, Electron43/Node24 own package, Playwright/CDP, real production credential/keychain interface with mock-keychain only for isolated mode, exact local authorization proxy.

- [ ] Build one immutable own Git-export signed package; record base5adc/runtime inputs/dist/shared Electron/signature and ownership, retain until main acceptance. Run existing relevant baseline; preserve exact source and canonical queue origin.
- [ ] Add tests/scripts/update-isolated-entry.test.ts; node scripts/rehearse-update.mjs --isolated from an owned cwd must fail usage before .env. Run old entry red. Actual owned-package probe must preserve old automatic-wizard expectation failure then show current navigation/key-page broken notice, production log and normal quit0/cleanup.
- [ ] Before implementation, add meaningful tests/scripts/update-startup-proof.test.ts: require first IPC before successful warmup before target model decryption failure; reject missing warmup/failure/IPC, wrong provider, wrong/reversed order and failed warmup. Add shared afterSave ordering and throw-prevents-next tests, watch red. New-module import errors are not behavioral failures.
- [ ] Implement thin dispatcher/new common update orchestrator/log verifier and optional shared hooks/budget. Absolute empty external evidence/input signature guards; short private root; corrupt own deepseek+ssh fixture and no handoff; current UI warning/credential refusal, refilled encrypted store/unchanged SSH+sentinel, complete chat, quit0/reopen/task+credentials persistence, second complete chat; exact startup logs and final drained model evidence; structured primary/cleanup errors and original input preservation. No source/test edits while related checks/runtime/build handles live.
- [ ] Run relevant entry/proof/UI-helper/credentials/inspector/reply/cleanup regressions, type/security/build. Public isolated update(two launches), fresh(actual Python/PTY/settings) and existing handoff(three launches) against own package. Save errors and fix only proven causes, await exact handles before edits.
- [ ] Fresh readonly review; incremental commits/local merge; main same checks/public runs and source/build continuity. Append only current isolated update partial acceptance and current shared-helper compatibility, preserve other900 source rows/old nested and outside acceptance/raw counts/two boundaries/resolved candidates; pending17 unchanged, no physical-swap/paid-API/OS-ACL claim.
- [ ] After actual main proof only: clean own package/export, restore audit, managed archive and verify archived attachment/path/Git entry absent/branch retained; then check final tasks and close docs. Full parity goal stays active, no push/release/formal App changes.
