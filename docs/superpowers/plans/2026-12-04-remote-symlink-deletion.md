# Remote entry deletion implementation plan

**Goal:** Make remote metadata/counting/deletion operate on entries, preserving symbolic-link targets.

**Architecture:** Reuse the existing production SFTP `lstat`; change the Workbench entry guard and recursive traversal. Tests invoke the public Workbench server against both controlled metadata and a real owned loopback SSH/SFTP service.

**Tech stack:** TypeScript, Vitest, ssh2, Node filesystem, existing Workbench server.

## 1. Red contracts

- [x] Add `tests/workbench/remote-path-entries.test.ts`: top-level directory/file/dangling links, stale child directory flags, slash stripping, terminal dot rejection, interior path preservation, normal directories, disconnected/read-only/error paths and bounded counting.
- [x] Extend only the owned `tests/helpers/loopback-ssh.ts` fixture with an explicit internal-link mode and real POSIX STAT/LSTAT/RMDIR behavior; retain its default no-link boundary.
- [x] Add `tests/workbench/remote-path-entries.integration.test.ts`: actual SFTP target hashes before/after, broken links, nested listings with followed-link metadata, ordinary tree deletion and root cleanup.
- [x] Run the new tests before production edits and retain the actual failures outside the checkout. Commit tests separately.

## 2. Minimal production fix

- [x] Update `src/workbench/backend.ts`: extend RemoteExecutorLike with lstat; add terminal-entry path validation; use lstat for pathInfo/deletePath and recursive child admission; recheck queued counting directories.
- [x] Run the new unit/real-SFTP cases, then relevant Workbench/local deletion, protocol, remote loopback/transport regressions and typecheck/build. Investigate failures before changing tests or limits.
- [x] Commit implementation separately; keep formal data/configuration and existing ownership guards intact.

## 3. Review and local integration

- [x] Independent read-only review, fix actionable findings with regression evidence.
- [x] Write `docs/reviews/2026-12-04-catchup-f14u-remote-symlink-deletion.md`, update history and remaining parity ledger; record actual platform and non-atomic SFTP boundary.
- [x] Verify feature/main cleanliness and merge locally under the standing authorization. Rerun appropriate actual SFTP and neighboring checks on main and save receipt.
- [ ] Continue the full remaining source/functionality matrix. No push/release/installed-App replacement.
