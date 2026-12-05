# Subagent host receipt implementation plan

**Goal:** 普通子任务的宿主验收回执实际进入父上下文，既有非契约结果及持久送达行为保持。

**Architecture:** Native既有sendCustomMessage正文条件包含outcome.receipt JSON，复用原outbox/确认/通知/唤醒链，不新增第二份状态。

**Tech Stack:** TypeScript, Vitest, real Native/Pi parent and OrchestrationDelivery, Electron/actual child process, localhost deterministic inference.

- [x] 基线运行delivery及task-executor。新建tests/runtime/subagent-host-receipt.test.ts：真实父会话先完成一轮使Pi持久文件存在，受控outbox分别包含accepted/blocked/invalid或无receipt成功/失败；真实flush后活动/落盘内容一致、宿主JSON逐字段相同、二次flush去重、0子进程及0额外模型请求，旧预期3失败/2通过；明确这是delivery边界夹具。
- [x] 新建e2e/subagent-host-receipt.spec.ts，实际start_subagent契约write/read-only，取宿主receipt和精确child/message ID，下一次父HTTP的该协作消息必须有相同JSON；重启后持久消息唯一、outbox确认保持、无子任务重跑且输入/结果SHA保持。旧实现两实际业务断言失败并留证据，提交测试。
- [x] src/runtime/native.ts条件添加参考正文（有receipt才添加完整JSON），跑相关runtime/持久送达/任务执行测试、类型/完整构建/凭据扫描、新增及原task-contract桌面；独立只读复核、分步提交。
- [x] 干净main no-ff合并/树相同，重新构建/相关测试/实际桌面，源码指纹/正常退出/临时根清理/源输入对账；更新主计划/验收/完整矩阵，归档worktree保留分支。总goal继续active。
