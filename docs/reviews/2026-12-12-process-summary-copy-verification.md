# GUI process completion assertion maintenance

## Scope and design

Update only the two GUI completion assertion sites in `e2e/thinking-process-ui.spec.ts` to match the existing `ResponseProcessView` contract: `.response-process-title` contains the completion state, while `.response-process-status` contains a separate tool-call count and tool duration. Assert the exact title (`已完成` / `Done`) and exact metadata text (`2 次工具调用` / `2 tool calls`), scoped to the same process header. The English title follows the current `已完成` translation in `src/ui/i18n/en.ts`.

No production code, fixtures, timeouts, snapshots or test skips change. All four cases and the checks for animation, active/completion state, thought and tool details, toggling, draft preservation, reduced motion, alignment below one pixel, themes, viewports and screenshots remain in place. The terminal's separate `已执行 2 步 · Shell` contract is unchanged.

## Original runtime failures

Source: `/Users/liuyue/.codex/audit-reports/EcoAI-Science/comprehensive-recheck-20261211/final-normal-verified.log`.

- The Chinese conversation case at original line 50 expected `已执行 2 步`; the real header was `已完成›2 次工具调用工具用时 0 秒` (failure 6).
- The English reduced-motion case at original line 140 expected `Executed 2 steps`; the real header was `Done›2 tool callsTool time 0s` (failure 7).

These failures identify stale combined-summary expectations rather than a missing completion state or tool-call count.

## Static verification

- `npm run typecheck`: exit 0 in the isolated worktree. Evidence: `/Users/liuyue/.codex/audit-reports/EcoAI-Science/comprehensive-recheck-20261211/process-summary-copy/typecheck.log`.
- `git diff --check`: exit 0. A direct comparison with the base file confirms that replacing exactly those two assertion sites reproduces the entire updated test file, preserving all other contents. Evidence: `/Users/liuyue/.codex/audit-reports/EcoAI-Science/comprehensive-recheck-20261211/process-summary-copy/static-contract.txt`.

## Runtime verification boundary

No Electron, real-kernel, full Node-test or shared-build run was started by this branch. The main audit owns the runtime lock and will independently review the change and rerun all four cases in this file on its final candidate. The static checks above do not establish runtime success.
