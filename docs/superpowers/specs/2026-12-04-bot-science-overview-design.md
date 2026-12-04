# F14ac Bot总览中的科研流程、复用和宿主验收

基线main `5777d90d`，固定参考DAWN `f8f0caab`。独立只读审计确认Bot坞的BotPane→BotCollaboration→BotTeamOverview独立于旧TeamPanel；后者的折叠状态卡和单任务详情不能替代Bot总览缺失的三项状态。

生产改动仅复用既有SciencePipelineStatus、ScienceReuseStatus、ScienceAcceptanceStatus，在总览目标之后传入同一team.pipeline/scienceBatch/tasks。普通团队无数据时不显示科研卡；保留成员/文本/文件操作、owner/scope守卫和既有公共schema。不新造科研结论或执行入口。

组件测试经公开BotCollaboration验证interrupted/completed/blocked、路线pending/conflict、复用/重跑与历史用量排除、真实规则字段及无宿主回执时不制造通过，保留owner切换隔离。

真实桌面验收用公开createBot创建三测试Bot，父模型经真正bot_list按明确职责选择互异id，以executors.botId启动模板批次；使用现有scienceBatchScenario子阶段，增加可选Bot执行者模式，默认agent模式保持。初始与局部重跑两个父轮均重新取本轮名册，按tool call id关联结果；缺失/重复角色或id不能退回位置猜测。incremental源A接受/B均值999受阻，派生A复用/B重跑完成，在真正Bot总览核对三卡、源文件与证明、原团队不变及暗色窄坞/重开。不得用renderer/store注入冒充Bot执行链，不能强制标记复用。

保留pass/basic-error/numeric-error/incremental/parallel的科学规则边界：pass/basic-error无数值validation，不能称均值已核验；numeric-error的999须blocked。新夹具选项只用于确定性测试，不改生产协议/权限。配置、DB、profile、Bot、模型服务和数据均自建，不用正式App/Keychain/外部服务，不推送发布。

独立codex分支，先红例、分步提交、适当UI/fixture/runtime回归与实际运行、类型/构建/凭据扫描、独立复核后本地main合并复验。完整剩余矩阵继续。
