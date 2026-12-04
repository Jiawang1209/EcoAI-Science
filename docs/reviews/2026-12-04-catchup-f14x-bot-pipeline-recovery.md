# F14x Bot科研流水线的待执行阶段恢复

状态：4次分步提交已以`e3091c5c`合入本地main并完成复验，合并树`8b8c1fcc0d3d41e82899b27f122ff3a4888ac544`与分支`3a9b6312`一致。基线`748eb989`，分支`codex/bot-pipeline-recovery`，参考固定DAWN `f8f0caab`。

## 问题与修复

`recoverBotTeam`将普通Bot队列在重启后中断，以避免未知文件副作用重放。但科研流水线的pending阶段尚未领取，主流程另有interrupted暂停/显式resume门；把它也记成failed会丢失原待执行任务语义，无端要求`acknowledgeInterrupted`和新增阶段尝试。

恢复参考的一行guard：有pipeline且任务pending时保留。`recoverTeamExecution`仍暂停流程，调度器只放行running流程；显式恢复仍检查状态revision、路线、冻结文件版本和旧执行排空。claimed/in_progress仍标失败、移除旧attempt，需核对并确认后才建立新尝试。普通非pipeline Bot排队任务仍中断，旧成员规则及既有回执不变。

## 验收证据

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14x/`。

- 原恢复/流水线3文件15项通过（`baseline.log`）。新增真实文件系统用例覆盖check/analyze/review三阶段、Bot历史先恢复/Team直接恢复两入口。真实Team JSON重新读取后，旧实现6项均把pending改failed（`red-valid-id.log`，6失败/2通过）。
- 首次fixture使用普通Team ID，被公开pipeline工具的ID校验拒绝，两条未知副作用控制用例因此假失败；改成合法的`pipeline-`加24hex后控制用例在旧代码通过。未改生产ID守卫；首轮`red.log`和全部证据保留。
- 最小修复后5文件34项通过（`green.log`，1.82s）。恢复保持任务完整内容和前阶段回执，重复恢复幂等，暂停时踢调度器不派发，错误revision不派发；公开resume无须额外ack，复用原taskID且仅派发一次。fixture返回受控失败停止下游，blocked重复resume也不派发。
- claimed/in_progress两控制例在新旧实现均保持失败/无attempt；不确认不派发，确认后新增taskID，只执行新尝试一次，旧任务及前阶段回执不变。
- `branch-summary.json`对账8份`green/`实际调度记录：输入/输出SHA保持、每例一次显式调度、自有根全部删除。实际使用新的调度器读取持久团队，不用内存替身替代存储或resume工具。
- 相关Node回归41文件277项通过（`regression-branch.log`，34.37s）；另外2文件7项流水线状态/Bot团队UI通过（`ui-branch.log`，2.15s）。类型检查、完整Electron/CLI/UI构建、全库/暂存区凭据扫描通过。构建保留原direct-eval和大chunk提示。独立只读复核未发现待修P0/P1/P2。

main复验：7文件41项通过（`acceptance-main.log`，5.87s，含2文件7项UI）。类型检查、完整构建、全库/暂存区凭据扫描通过；`main-summary.json`对账8例实际JSON/恢复/调度记录，均输入输出SHA保留、显式单次调度且自有根删除。main最后补记仅改文档。

## 边界

实际验收是macOS私有文件系统、Team持久化、恢复和调度器/公开工具链。注入的memberRunner仅记录调度并返回固定失败；前阶段接受回执为合成fixture，不证明Native/Pi执行、模型能力或科研准确率。不调用子执行器、付费API、真实外部聊天或正式远端。

正式App配置/凭据/数据不作材料，不推送发布。完整剩余来源/功能矩阵仍进行中，本项关闭不等于总goal完成。
