# Frozen Bot task message implementation plan

**Goal:** 公开Bot任务补充遵守现有冻结门，普通团队正常收信不退化。

**Architecture:** Native.messageBotTask在写盘/调度前复用现有assertExternalMutation，保留owner/member/finished检查及原非冻结发送路径。

**Tech Stack:** TypeScript, Vitest, real Team scheduler/state, Electron/Pi/Python, existing localhost inference fixtures.

- [x] 基线运行现有Bot操作及pipeline恢复；新建tests/runtime/frozen-bot-task-message.test.ts，以真实持久化pipeline/approvedPlan及scheduler装配到Native入口，覆盖科研运行/暂停双反例、批准绑定已被下层邮箱拒绝的控制、普通正控制及finished/foreign-owner控制；旧版预期2失败/4通过，记录文件和executor边界。
- [x] 新建e2e/frozen-bot-task-message.spec.ts：既有真实Bot科研批次完成并稳定持久化后公开补充，应拒绝且team/输入/产物SHA不变；普通公开派单完成后补充，应成功、真实HTTP携带新指令、成员轮次增加、原任务不重派。旧实现真实冻结反例必须失败，普通控制应通过，保存全部隔离证据并提交测试。
- [x] 在src/runtime/native.ts原发送前加 `control.scheduler.assertExternalMutation(teamId)`；相关runtime/Team/Bot测试、类型/完整构建/凭据扫描、新增及既有Bot科研/普通协作桌面通过；独立只读复核，分步提交。
- [x] 干净本地main no-ff合并和树相同；main重新构建/相关测试/实际桌面，源码指纹、正常退出、私有根清理和输入/结果保持核对。更新主计划/验收/完整矩阵，归档完成worktree、保留分支；总goal active。
