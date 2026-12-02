# F11a Frozen Handoff Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans inline. The user preauthorized implementation, per-feature commits and local main merges; use requesting-code-review for independent read-only review before merge.

**Goal:** Freeze selected parent text into child delegations and expose a truthful read-only run overview.

**Architecture:** Extend the current parent coordinator and per-call child directories; Pi owns branch/transcript. A read-only projection exposes execution facts without creating a second scheduler. Full F11 budgets and collaboration workbench remain explicitly tracked separately.

**Tech Stack:** TypeScript, Zod/TypeBox, Pi, Electron, React, Vitest, Playwright. No new dependencies; protocol8.45/schema20.

## 1. Baseline and red tests

- [x] Create `codex/frozen-handoff` outside the checkout at `/Users/liuyue/.codex/worktrees/ecoai-catchup/frozen-handoff`; baseline9files78passed. Preserve main `169090c2`, formal app data and the DAWN reference.
- [x] Archive d47 source/tests outside the checkout. Add `tests/subagent/context-handoff.test.ts`, `context-handoff-tool.test.ts`, `tests/orchestration/run-overview.test.ts`, `tests/ui/run-overview.test.tsx`. Keep standalone handoff coverage; reserve actual contract-specific cases for F12 and retain that requirement in the master plan.
- [x] Run `npx vitest run --project node tests/subagent/context-handoff.test.ts tests/subagent/context-handoff-tool.test.ts tests/orchestration/run-overview.test.ts` and `npx vitest run --project ui tests/ui/run-overview.test.tsx`. Save missing capability failures under external f11a evidence, then commit tests.

## 2. Freeze and execute selected parent text

- [x] Add `src/protocol/context-handoff.ts`, `src/subagent/context-handoff.ts` with bounded capture, strict validation, immutable publication and readback. Preserve EcoAI branding in the prompt envelope. Example request: `{agent:'scout',task:'inspect',handoff:{recentMessages:2}}`.
- [x] Extend `src/orchestration/store.ts` and `src/subagent/run-dir.ts` with `handoffSha256?: string | null`; bind once, reject conflicts. Share strict parsing with cold reads, preserving F10 atomic enqueue+unpause and recovery semantics.
- [x] Add preparation/capture hooks to `src/subagent/tool.ts`, `executor.ts`, `orchestration.ts` and five-tool facade. Prepare before service admission; re-read/compare before spawn. Background uses the service store even when the raw execution adapter omits nested admission; preserve absence binding and no-recapture continuation. Existing old failure metadata and cancellation-close behavior remain.
- [x] Wire `NativeRuntime` capture from the current Pi branch. Add red/green tests for binding loss, cross-child replacement, legacy recovery and queued snapshot changes. Run subagent/orchestration/runtime suites and commit the feature.

## 3. Read-only run projection and visible entry

- [x] Add `src/protocol/run-overview.ts`, `src/orchestration/run-overview.ts`. Add `controlPhase(id)` to the service and optional runtime projection. Cold reads validate without Store construction or recovery writes. Example cold projection: `{ownerSessionId:'p',source:'disk',runs:[{id,kind,label,address,state:'running',epoch:1,updatedAt,phase:'unknown'}]}`.
- [x] Add `getRunOverview` in operations/backend/runtime interfaces, protocol version8.45, native live wiring, ownership and handoff binding validation. Add mock return and update exact operation allowlists/counts in affected tests. Test wrong owner, no state, malformed state/messages, handoff corruption and unsupported runtime.
- [x] Add `src/ui/run-overview.tsx` to `TeamPanel`; pass client and original subagent navigation from App. Include both existing empty/team layouts, locale subscription, owner-scoped lifecycle, polling cleanup and authored text. Copy only related CSS/English strings; preserve editor/gallery/UI fixes.
- [x] Run `tests/workbench/subagent-view-backend.test.ts`, protocol/IPC/server/client coverage and UI projection/team tests; commit the wiring.

## 4. Isolation, acceptance and local merge

- [x] Build, then add `e2e/observable-handoff.spec.ts` and local deterministic handoff scenario. Verify actual Pi selection, process input, immutable file contents across continuation/reopen, read-only cold inspection, missing snapshot errors and old child dock navigation. Capture/view real screenshots under external evidence.
- [x] Run `npm run typecheck`, `npm run build`, `npx vitest run --project node --project ui --maxWorkers=4`; real Electron orchestration/subagent/team/Bot and F07—F10 regressions, existing14visual and3performance checks. Save first failures, explain before fixing, do not relax assertions or update baselines without inspected evidence.
- [x] Independent read-only review, resolve actionable defects, update README/history/gap/master plan and f11a acceptance report with current results and remaining F11b/F11c/F12/F13 scope. Commit evidence, no-ff merge into local main, rebuild/targeted verify source identity, docs-only completion record, remove owned worktree and retain branch/evidence. No push/release/installed-app replacement.

最终验收：630 个文件、6511 项 Node/UI 通过（10 项既有条件跳过），60 项 Electron、14 项视觉、3 项性能通过。本地 main 合并 `ed82b34c`，重建和 49 个文件、605 项定向检查通过。F11 总项和追平目标保持 active；继续 F11b，再完成 F12/F13 依赖、F11c 和 F14。
