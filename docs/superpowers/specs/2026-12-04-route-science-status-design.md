# F14aa 路线查看中的只读科研状态

基线main `0d69940d`，参考固定DAWN `f8f0caab`。独立只读审计确认`routeTurnDenial`缺`science_pipeline_status`，也漏本仓已有`science_batch_status`；Native外门先执行本检查，故讨论/方案门虽放行仍不能在带view/search路线标记的回合读取科研状态。

最小改动为当前reads集合并入这两个名称，保留`subagent_context_sources`等本仓增强。状态工具仍校验当前session所有权和pipeline/batch类型；start/resume/cancel及写入/执行仍拒绝。search受控元数据更新、continue之前的讨论边界均保持。

先用纯门反例及真实NativeRuntime注册工具链复现。Native夹具使用私有workspace/session/models、显式空技能/子agent目录、注入离线凭据及自有未执行child入口；预建惰性流水线/批量JSON，不调用模型或启动任务。view/search下查询两status成功且文件/任务/revision不变，错误别名/跨session仍拒绝；六个变更工具仍在路线外门拒绝。讨论/方案叠加覆盖原放行规则。

独立codex分支，多次提交，适当回归、类型/构建/凭据扫描和独立复核后本地main合并复验。测试不使用正式App/配置/科研数据/Keychain，不推送发布。不把离线注册工具验收表述成真实模型科研能力。
