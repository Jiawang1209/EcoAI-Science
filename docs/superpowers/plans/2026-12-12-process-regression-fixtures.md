# Desktop regression fixture alignment

The default simple presentation closes the unified outer response process and does not mount its tool DOM. Older tool-focused Electron cases must open that disclosure before checking the inner tool row. The shared `展开过程(owner, processIndex, timeout)` fixture waits for the specified process inside its main/dock owner, clicks it if closed, and verifies `aria-expanded=true`. It cannot succeed with zero matching processes. Multi-round cases open each new process explicitly.

Adapt tool-collapse, elapsed-time, artifacts, plan mode, redirect, command environment, orchestration, permissions, side sessions, team, parent subagent, remote commands and remote plotting checks. Preserve all inner default-collapse, failure/exit-code, timing, animation, permission, interrupted-status and result assertions. The parent/child isolation case also confirms the parent subagent tool is mounted before asserting that child tools are absent. Child panes render ToolRow directly and receive no outer-process helper.

This branch changes only E2E fixtures, specs and this plan. No production behavior, display modes, existing assertion timeouts, snapshots or thresholds change. The route PDF case and its production reading-layout repair are isolated in `codex/route-pdf-reading-height`; the measured 118.83px viewport did not meet its original >180px requirement and is not addressed here.

Validation on source head `09db5047f24db042471cac7cdfcfb2a2b9cf1280` with these fixture changes:

- TypeScript passed before Electron validation and again in `process-fixtures-final-typecheck-20261212` after it; `git diff --check` also passed.
- `process-all-fixtures-electron-20261212`: 13 files, 88 cases; 87 passed, 1 environment failure, 0 skipped and 0 flaky. The real-kernel redirect case failed before reaching the new disclosure action because isolated HOME could not import `ipykernel_launcher`.
- `process-kernel-fixtures-electron-20261212`: the same real-kernel redirect case and the affected remote plotting case both passed (2 passed, 0 skipped, 0 flaky). The rerun kept private HOME/config/database/Jupyter directories and used the existing CLT Python packages read-only through command-local `PYTHONPATH=/Users/liuyue/Library/Python/3.9/lib/python/site-packages`, with `PYTHONDONTWRITEBYTECODE=1` and `DAWN_TEST_PYTHON=/Library/Developer/CommandLineTools/usr/bin/python3`. Only baseline audit kernelspecs were copied into private HOME; no package installation or formal application configuration was changed.
- Across those runs, all 89 distinct cases in 14 files have passing evidence. This is combined evidence, not a claim that the initial 88-case command exited successfully.

Logs, Playwright JSON, screenshots/traces and command receipts are under `/Users/liuyue/.codex/audit-reports/EcoAI-Science/comprehensive-recheck-20261211/` with the run names above. The Electron desktop lock was released after the two-case rerun. Review the complete diff before local-main integration; do not merge or push from this branch.
