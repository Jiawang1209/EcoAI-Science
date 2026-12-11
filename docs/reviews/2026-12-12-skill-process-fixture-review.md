# 技能读取回执的过程展开夹具复核

基线：本地 main `4ebf7117f10d43b45d200fccb5b343a442022b23`；分支 `codex/skill-process-fixture`。

## 真实失败与原因

完整 Electron 正常套件的 `final-normal-verified.log` 第 4、5 个失败分别发生在 `skill-retrieval.spec.ts:10`、`:35`：等待 `.skill-read-summary` 25 秒后报 element(s) not found。失败截图及 error-context 中分别存在「已完成 2 次工具调用」和「已完成 1 次工具调用」，外层过程处于默认收起状态。

`ResponseProcessView` 只在外层展开时挂载工具 DOM。`ToolRow` 的读取摘要位于内部工具折叠体之外，指纹及免责声明位于工具展开体内。因此原测试在展开外层之前检查摘要，无法抵达它原本要验证的内部折叠行为。手动 `/skill` 的宿主回执由 `native.ts` 发出 `tool_end(toolName=skill_read)`，同样属于该响应过程，不能按 `use_skill` 查找。

## 改动与保留的判据

仅修改两个用例：发送前在 `main.main` 记录本轮过程下标，首次读取和重载恢复后均调用现有 `展开过程(owner, processIndex)`。不修改共享 helper、默认展开状态、超时、模拟结果或生产代码。

检索用例仍检查 `search_skills`、`use_skill`、`contentSha256`、`match` 请求和 `data-complete=true`；增加外层默认收起断言。展开外层后，先确认内部 `use_skill` 仍收起且摘要可见，保留 `skill-read-collapsed.png`；再打开内部工具，保留内容 SHA-256、免责声明和 `skill-read-expanded.png` 检查。重载后只显式展开外层，再检查原技能摘要恢复。手动用例继续验证 `scientific-review` 及重载恢复，并限定宿主 `skill_read` 来源。

## 已执行检查与待验证边界

- `HOME=/Users/liuyue/.codex/worktrees/skill-process-fixture npm run typecheck`：exit 0。
- `git diff --check`：exit 0；已逐项核对请求、截图、完成状态和恢复断言。
- 原始 red 及类型检查证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/comprehensive-recheck-20261211/skill-process-fixture/` 中的 `original-red.log`、`typecheck.log`。
- 本分支未运行 Electron、真实内核或全 Node 套件，未构建或改动主仓 `dist`。主任务正在独占 Electron；实际 green、独立审查与本地 main 集成由主任务后续执行，本记录不宣称回归已通过。
- worktree 附件尝试返回 `thread attachment identity count exceeds 100`，未影响隔离 checkout；未推送或发布。
