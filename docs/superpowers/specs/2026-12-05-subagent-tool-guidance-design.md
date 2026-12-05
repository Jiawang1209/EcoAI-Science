# 模型可见的子任务契约与交接说明

基线main 516961a2；固定参考DAWN f8f0caab。用户已授权逐功能分支、分步提交、本地main合并和验收；不推送发布、不替换已安装App，不使用正式配置/凭据/数据。

当前subagent参数已经支持contract和完整handoff选择，Native也注册了subagent_context_sources。生产description却缺契约的宿主验收/默认只读/chain阻塞说明，交接只提recentMessages，缺来源ID、历史版本未复核、路线非批准与科研契约/独立审阅边界。属于模型可见说明差距，不冒称这些schema/执行能力尚未实现。

方案选择：在createSubagentTool沿用固定参考的两段说明，保留本地已有“续问复用原快照”。只补contract一句及扩展handoff字符串。单改schema不能补全实际说明，重构注册层则没有必要。名称、品牌、参数和执行/冻结/权限/宿主验收逻辑保持。

实际消费者是Native构造createSubagentTool，经customTools进入Pi，再序列化为真实HTTP请求的function.description。验收新增实际Electron/API边界用例：先确认schema已有各字段及来源工具，再记录所有说明条款的有无；旧产品应仅说明缺失，已有schema/复用提示对照通过。绿色要求真实API载荷包含完整指导。localhost确定性模型只验证注册传输，不证明外部模型遵从或决策改善。

执行控制用已有evidence-handoff的真实来源查询、指定正文/路线/历史产物指纹及只读Pi接收，以及task-contract五种模式的实际工具/文件/宿主receipt/重启。相关Node测试、类型、完整构建、凭据扫描；独立只读复核后本地main同组复验。正式完整来源/功能矩阵仍active。
