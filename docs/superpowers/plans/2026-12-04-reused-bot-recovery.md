# Reused Bot recovery implementation plan

**Goal:** 历史采用任务在恢复时不产生本次Bot新回执，普通回执补回能力保持。

**Architecture:** backend的botBridge.recover在寻找member/分支处理前跳过task.reusedFrom。复用判定和调度保持，outbox不承担历史身份推断。

**Tech Stack:** TypeScript, Vitest/SQLite, actual Electron/Pi/Python with existing localhost science fixture.

- [ ] 基线：运行 `npx vitest run tests/workbench/bot-result-receipts.test.ts tests/bot/recovery.test.ts`。
- [ ] 在 `tests/workbench/bot-result-receipts.test.ts` 增加completed/failed/cancelled历史任务恢复反例：源回执先入库，复制team并标记 `reusedFrom:{teamId:source.id,stateRevision:1,itemId:'a'}`，追加普通已终结控制任务；保存/读回team，recover两次，断言只有源+普通两回执、无derived旧任务回执/产物提升，源行及文件保持、无runtime.start。运行该文件保存预期3失败红证据；提交测试。
- [ ] 新建 `e2e/reused-bot-recovery.spec.ts`：使用现有 `scienceBatch:'incremental',scienceBatchBotExecutors:true`，真实UI请求源A/B（B数值999阻断）和派生A复用/B重跑（均3），读取私有SQLite确认尚无派生旧任务回执；停止owner，删除恰好一条最后的普通回执作为正向恢复探针。真实重启/重新订阅，等普通结果补回，保存并断言无历史新回执、源/派生任务及输入/采用产物保持，无新历史Bot-result队长标记。以旧生产构建运行，业务断言必须失败；保存私有根清理和正常退出证据，提交。
- [ ] 最小生产改动 `src/workbench/backend.ts`：`if(task.reusedFrom)continue // Historical adoption is not a new Bot delivery.`。运行相关backend/Bot恢复、持久化及实际科学集成，类型/完整构建/凭据扫描；新E2E及现有Bot科学总览/非Bot增量回归通过；独立只读review；分步提交。
- [ ] 干净本地main no-ff合并及树相同检查；重新构建/相关测试/实际桌面，源码指纹、正常退出/所有私有根清理与输入/来源保持核对。更新主计划、验收记录和完整来源矩阵，归档完成worktree，保留分支；总goal active。
