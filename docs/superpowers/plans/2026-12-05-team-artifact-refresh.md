# Team artifact refresh implementation plan

> **For agentic workers:** execute sequentially, independent read-only review before local merge.

**Goal:** active Team updates refresh host-accepted artifacts through the existing guarded loader.
**Architecture:** reference App team event handler plus current loadArtifacts owner/generation protection.
**Tech Stack:** React/nanostores, Vitest App/client, actual isolated Electron/Native/Pi/TaskExecutor/localhost inference.

- [x] Baseline artifact-refresh-fence/task-artifacts tests.
- [x] Add `tests/ui/team-artifact-refresh.test.tsx`: actual App protocol subscription, active/foreign owner and older response controls; run red with old App.
- [x] Add `e2e/team-artifact-refresh.spec.ts`: actual Team worker contract produces/host accepts owned file; record actual team events and listArtifacts requests/results without changing results; visible accepted artifact and true restart/input/version persistence. Full old build and red/control evidence.
- [x] Change `src/ui/App.tsx` team branch to `{setTeam(u.team);if(u.sessionId===$activeSessionId.get())void loadArtifacts(client,u.sessionId)}`; run green and related artifact tests.
- [x] `npm run typecheck`, `npm run build`, `npm run security:check`, new desktop plus artifact-refresh fence regression; independent review and acceptance commit.
- [ ] Merge local main, repeat related tests/build/desktop on actual main, record receipt and archive feature worktree; refresh App source audit and keep whole goal active.
