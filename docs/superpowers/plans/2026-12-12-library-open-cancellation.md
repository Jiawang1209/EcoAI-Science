# Library Open Cancellation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline. Parent explicitly prohibits further subagents and owns integration.

**Goal:** Make panel unmount cancel the actual library open job and stop unfinished copy/reading work without late navigation.

**Architecture:** Carry optional UUID through existing protocol and shared UI open helper into PdfResearchService.job. Keep copy helper cleanup, add open-level cleanup of newly materialized files, and optional cancellation checkpoints to reading-store CAS writes.

**Tech Stack:** TypeScript, Node fs/promises, SQLite, React, Vitest/jsdom.

---

### Task 1: Reproduce the broken cancellation contract

**Files:** `tests/files/advanced-literature.test.ts`, `tests/ui/literature-library-panel.test.tsx`, `tests/protocol/literature-library.test.ts`, `tests/files/pdf-reading.test.ts`.

- [x] Add service regression using the existing setup fixture. Add a real `fs.open` wrapper only for target `reading-library` copies, run the original `FileHandle.write`, hold its completion, call `service.cancel('s',jobId)`, release and assert rejected cancellation, absent target and idle service. Use `api.open({...request,jobId} as Parameters<typeof api.open>[0])` for the pre-schema red phase.
- [x] Pause reading.read after copying; cancel, release and assert no reading.write or acknowledge, absent new copy. Inject a reading failure on a newly created copy and assert cleanup, then retry successfully. Repeat failure with an existing copy and assert bytes retained.
- [x] Queue a real PdfReadingStore.write behind a held read, cancel the second queued write and assert its revision/content never commits. Existing calls without signal are retained as controls.
- [x] Render a paper with a PDF source, hold open response, click open, unmount, assert open request has UUID and cancel request contains identical sessionId/jobId. Release response and assert no `dawn:pdf-jump` navigation.
- [x] Assert `openLiteraturePaper.request.safeParse` accepts old request and optional valid UUID, rejects invalid UUID.
- [x] Run `node_modules/.bin/vitest run --project node tests/files/advanced-literature.test.ts tests/files/pdf-reading.test.ts tests/protocol/literature-library.test.ts --reporter=json --outputFile=<audit>/red-node.json`; run UI file under `--project ui`. Save command, stdout, stderr and exit codes to audit root. Confirm actual behavior assertions fail rather than module-loading errors. Commit failing tests.

### Task 2: Implement the minimal cancellation chain

**Files:** `src/protocol/literature-library.ts`, `src/ui/literature-library-panel.tsx`, `src/files/advanced-literature.ts`, `src/files/pdf-reading.ts`.

- [x] Extend open request with `jobId:z.uuid().optional()`; UI open payload adds `jobId:activeJob.current`; service registration uses `request.jobId??randomUUID()`.
- [x] Track successful new copy with `created=false`; set true only after copyPdfFile resolves. Wrap copy/reading path in try/catch and `if(created) await unlink(path)` on error. Never unlink a preexisting project PDF.
- [x] Check `signal.throwIfAborted()` after asynchronous read boundaries, before reading write, after writing and before acknowledging updates. Pass signal to reading.write.
- [x] Extend reading.write with fourth optional `signal?:AbortSignal`; check before queue work, after read, after mkdir and after temporary write before rename. Pass `{signal}` into temporary writeFile when present; always remove temporary in finally.
- [x] Run the same Node/UI commands with green JSON output; inspect each test count, failures and exit code. Commit implementation and tests.

### Task 3: Verify and hand off

- [x] Run targeted neighboring file-copy, reading, advanced-library, protocol and UI suites once; run `node_modules/.bin/tsc --noEmit` with isolated HOME/TMPDIR/JUPYTER_CONFIG_DIR. Save commands/logs/JSON/exit codes under audit root.
- [x] Review `git diff main...HEAD` for unrelated changes, check `git diff --check` and clean branch status. Record scope, red/green counts, exact files, HEAD and runtime limitations in audit report. Update plan checkboxes and commit documentation evidence pointers.
- [x] Return branch and commit list to parent; do not merge, push, build or launch Electron.


## Execution record

- 2026-12-12: worktree relocated per desktop convention to `/Users/liuyue/.codex/worktrees/library-open-cancellation/EcoAI-Science`; isolated HOME is its parent with private tmp/jupyter directories.
- Valid red evidence: `red-node-final.json` 16 tests, 10 passed / 6 failed on behavior assertions; `red-ui-ready.json` 4 tests, 3 passed / 1 failed on missing open jobId. Earlier missing-worker runs are retained and excluded from the red proof.
- Minimal green: `green-node.json` 16/16; `green-ui.json` 4/4. Neighbor regression: `neighbor-node-ready.json` 40/40; `neighbor-ui.json` 12/12. Typecheck exit 0.
- Existing parent-baseline native workers were copied read-only into this isolated tree and hashes recorded, without running a build. An initial neighbor run missed the export worker (39/40); after copying the existing export worker, the complete same selection passed 40/40.
- Evidence root: `/Users/liuyue/.codex/audit-reports/EcoAI-Science/comprehensive-recheck-20261211/library-open-cancellation/`; every check includes command, isolated environment, stdout, stderr, exit code and JSON where supported.
- Self-review: production diff limited to open UUID transport, open checkpoints/owned-copy cleanup and optional reading-write signal. Existing job owner/budget protections, readonly classification and snapshot/translation behavior retained; neighboring controls passed. No protocol-version bump; build/Electron/browser checks remain with the parent integration task.
- Filesystem cancellation checks apply before atomic rename submission. A rename already submitted may commit metadata; the open-level post-write checkpoint still rejects cancellation, suppresses cursor acknowledgement and removes this attempt's new PDF. Retry retains valid reading metadata. No rollback of another writer's committed record is attempted.


### Review Task 4: Serialize opens of the same materialized PDF

**Files:** `src/files/advanced-literature.ts`, `src/files/pdf-research-service.ts`, `tests/files/advanced-literature.test.ts`.

- [x] Add a real service regression: pause A after materializing the PDF; start B; observe B stays pending; cancel A and resume; assert A rejected, B successful and B.document still exists.
- [x] Add a queue cancellation regression: hold reading work, queue four opens, assert an unrelated collection still enters the existing work budget, cancel queued B and observe rejection before A resumes; abort/release the rest, assert idle and same-ID retry works.
- [x] Run these tests against current implementation and preserve valid red JSON.
- [x] Register cancellable open waiters separately, key turns by realpath(workspace)/paper/fingerprint, race queued waiting against AbortSignal and enter host.job only after acquisition. Release tail/Map on every exit; retain active lock until its predecessor completes. Forward service cancel/close to pending opens and report busy including pending opens.
- [x] Run targeted tests, the same neighbor Node/UI selections and typecheck; save evidence and commit. Review cancellation and lock cleanup, update report/result and hand off for independent review.


## Review correction verification

- Parent review identified a same-document ownership race in the initial new-copy cleanup. This was a required correction before integration, not accepted as a final limitation.
- `red-open-queue.json`: 13 tests, 11 passed / 2 failed with B returning before A released and queued cancellation waiting for A. Then `green-open-queue.json`: 13/13.
- Final production scope includes `pdf-research-service.ts` to forward cancellation/close to separately registered waiting opens and include them in busy status. Same-document locks use canonical workspace, paper and fingerprint; only the lock owner enters the existing four-slot host.job. Waiting opens have a separate 64-entry bound.
- Additional controls cover cancellation of all queued tails while A remains active, immediate same-ID reentry without losing A's lock, complete Map cleanup, and service shutdown draining active/queued opens before database close.
- Final after correction: `final-node.json` 43/43 across eight Node files; `final-ui.json` 12/12 across three UI files; `final-typecheck.command.json` exit 0. No source changes after these checks. Build and real UI runtime remain parent-owned.


### Review Task 5: Preserve replaced files and parents during cancellation cleanup

**Files:** `src/files/pdf-file-source.ts`, `src/files/advanced-literature.ts`, `tests/files/advanced-literature.test.ts`.

- [x] Add real service regressions holding reading after copy: replace PDF path with another file, cancel and assert replacement bytes/identity remain; move its parent, replace parent with an external symlink, cancel and assert external target and moved original remain.
- [x] Run the new cases against current branch and retain valid red JSON. Commit tests before production changes.
- [x] Return actual new file identity from copy FileHandle.stat with canonical parent/dev+ino ownership; introduce a PDF-copy-specific safe cleanup check using realpath/lstat identities. Use it both for copy failures and advanced open failures, skipping changed entities.
- [x] Run the original cancellation/queue controls, Node/UI neighbor selection and typecheck; verify diff, update final audit/result and hand off without integration.


## Identity cleanup review correction verification

- `red-cleanup-identity.json`: 16 tests, 14 passed / 2 failed. Both failures were actual deleted data files (ENOENT after replacement and after parent-symlink substitution), not module-loading failures.
- `green-cleanup-identity.json`: 20/20 including both service replacement regressions and original file-copy controls.
- Final after identity correction: `identity-final-node.json` 45/45 in eight Node files; `identity-final-ui.json` 12/12 in three UI files; `identity-typecheck.command.json` exit 0.
- `copyPdfFile` returns the identity read from its actual output FileHandle plus canonical target parent/dev+ino, rather than inferring ownership from a later path lookup. Advanced open and partial-copy cleanup share the PDF-specific `removePdfCopy` guard. Parent/leaf lstat checks reject substitutions and symlinks; parent realpath must remain canonical. Only an unchanged owned entity is removed. Metadata-only checks and unlink use synchronous fs calls to avoid an asynchronous JavaScript gap; no PDF content is synchronously read.
- Latest production scope is six files, adding `src/files/pdf-file-source.ts` for this review correction. No translation/readOnly/snapshot semantic expansion, build, Electron, browser, push or main integration occurred.

Integration update: the root agent versions the backward-compatible optional open jobId as protocol 8.57 after source-fragment protocol 8.56. Targeted protocol and real-service Node cases pass against that candidate; complete desktop and integrated gates are recorded by the root audit. Product version remains unchanged.
