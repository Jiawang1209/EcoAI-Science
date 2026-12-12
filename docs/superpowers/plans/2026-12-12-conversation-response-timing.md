# Conversation response timing implementation plan

**Goal:** Port DAWN e26ea08c into EcoAI, preserving its existing correctness fixes and brand. User has authorized implementation, isolated feature branches and local-main integration.

**Architecture:** Host records optional startedAt/endedAt on the user request; idle/exit/new request finalize monotonically. Pre-tool prose is marked progress and displayed inside a compact, accessible process list. Pure replies retain the full response clock. Preserve visible historical reasoning, file/output links and loading/error/permission/stopped states. Do not invent timing for old history.

**Decision:** Port the upstream behavior, adapt local owner/source contracts. Avoid wholesale file replacement because EcoAI retains sourceTurnId across absorbed thoughts, stored manual expansion, file-path portability, composer recovery and PDF/workspace protections. App release version stays unchanged; optional wire fields advance EcoAI protocol 8.57 to 8.58 with local tests. Phase grouping b36d2633 is a subsequent independent branch.

**Files:** protocol/events and version; runtime/history/types/native; workbench/events/restored-items/desktop-notify; UI response-process, response-process-view, views, App, styles and English labels. Tests cover schemas, history, host lifecycle, process presentation and actual Electron stream/tool/permissions/reload paths. Existing quote-origin and manual expansion behavior remains covered.

- [x] Run existing focused parser/history/host/view tests in private HOME to establish baseline.
- [x] Port e26ea08c test deltas first; retain EcoAI-specific regressions, adjust only own protocol-version expectations. Run semantic red and retain failures externally.
- [x] Port production deltas by three-way merge against reference blobs. Resolve protocol independently; preserve fragment sourceTurnId and existing manual expansion. Use original source identity when rendering thought data attributes.
- [x] Run focused Vitest, typecheck, full build, actual Electron unified process/thinking/progress/tool elapsed and quote-origin cases. Inspect resulting screenshots and do not update visual baselines automatically.
- [x] Review production/test diff independently; fix defects and retest. Commit changes, fast-forward local main only after passing the required gates.

**Commands:** use the audit runner in the external conversation-parity-20261212-103159 report directory; all commands execute in this isolated worktree with private HOME/TMPDIR. `vitest run tests/ui/response-process.test.tsx tests/ui/response-process-grouping.test.ts tests/ui/turn-process-view.test.tsx tests/workbench/response-process-events.test.ts tests/runtime/history.test.ts`; `npm run typecheck`; `npm run build`; `playwright test -c playwright.normal.config.ts e2e/unified-response-process.spec.ts e2e/thinking.spec.ts e2e/thinking-progress.spec.ts e2e/tool-elapsed.spec.ts`.

Local compatibility checks also cover completed timing receipts and background progress: host request-to-idle boundaries control activity, so a provider message-end cannot unsubscribe a still-running tool response. Manual thought choices and original source ids remain preserved.
