# Plan answer admission implementation plan

> **For agentic workers:** sequential implementation with independent read-only review before local merge.

**Goal:** prevent messages and config mutation during real plan answer transactions.
**Architecture:** existing session-scoped方案答中; two entry guards matching pinned reference; retain current lifecycle/model/stop defenses.
**Tech Stack:** TypeScript, Vitest, actual Native/Pi, isolated Electron/Playwright/localhost inference.

- [x] Baseline `npx vitest run tests/runtime/plan-mode.test.ts tests/runtime/approved-plan.test.ts`.
- [x] Create `tests/runtime/plan-answer-admission.test.ts`: same-tick real answerPlan versus text/images/plan/thinking/permission, normal controls/other-session/failure release. Run old code red and retain exact admission evidence.
- [x] Create `e2e/plan-answer-admission.spec.ts`: private archive read wait through original fs, public concurrent requests, exact failure/no new inference/Pi user message, release and legitimate operations, true restart. Full old build and real red.
- [x] Add at setConfigOption top: `if(this.方案答中.has(sessionId))throw new UserFacingError('正在处理方案，处理完再修改配置')`. Add at送一轮 before stop check: `if(this.方案答中.has(sessionId))throw new UserFacingError('正在处理方案，处理完再发送')`.
- [x] Run related tests green; `npm run typecheck`, `npm run build`, `npm run security:check`, desktop new+existing plan execution; independent review.
- [ ] Commit acceptance, local merge, main actual tests/build/desktop repeat and final receipt, archive feature checkout; refresh source audit and keep full goal active.
