# Bounded table read failures

Reference: dawn-science 0154a712, bounded review read introduced upstream in 1e966a34. Shared bounded-read helper swallowed readSync errors and supplied an empty buffer. A .txt table with EIO during sniffing became prose, so table review returned no summary and bypassed the existing backend skipped/error message.

Plan and implementation: remove the empty-buffer fallback; retain finally-close, existing read limits and backend handling. A read error must remain an error, while fileDiff still provides its ordinary textual diff.

Baseline evidence: unit regression resolves undefined instead of rejecting EIO. Real Electron IPC reproduces a valid textual diff with the table field missing (red-v2); first exploratory E2E failed because dynamic import is unavailable inside Electron evaluate and was corrected to process.getBuiltinModule. Both records are retained separately.

Validation: bounded-read/table parsing/path guard unit coverage, typecheck/build, actual fileDiff IPC read failure + retry, existing large-table IPC cap test and normal preview tests.

Results: focused units 104/104, typecheck/build pass, real Electron review/CSV/preview-failure 7/7. Independent read-only review found no blocking issue. Final gate evidence resides in external audit directory reference-followup-20261212-080216.
