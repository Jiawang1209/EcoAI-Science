# F14an 普通子任务宿主回执回传

基线main64aa0ffb，固定DAWN f8f0caab，参考6f80f389。Native的OrchestrationDelivery已有父会话实际持久化确认、忙碌/关闭/暂停保护和去重，但sendCustomMessage正文只带子任务output/error。store已保留的宿主receipt未进入此父上下文，不能用既有Bot结果回执修复替代普通子agent消费者。

采用参考的条件正文：有outcome.receipt时，在原子任务输出之前加“宿主契约回执：”及完整JSON；没有回执时完全沿用旧正文。使用现有宿主数据，不重算状态、不提升产物、不改失败/取消/重启/去重及唤醒行为，也不制造回执。协议、UI和品牌保持。

验证两层：受控outbox结果经真实Native/Pi父会话和实际delivery落入活动上下文及持久文件，accepted/blocked/invalid逐字段一致，legacy成功/失败无receipt不添加；二次flush不重复、不触发额外推理或子进程。此层不声称真的执行子任务。实际Electron/Pi子进程走现有冻结契约write/read-only场景，由真正宿主产生accepted/blocked，验证下一次父模型HTTP中该精确子任务的协作消息有相同receipt、重启历史不重复、源输入/产物保持。旧版先红，最小实现、相关回归/独立复核/分步提交后合本地main复验。正式App/配置/凭据/研究数据不用作fixture，不推送发布；完整矩阵及总goal active。
