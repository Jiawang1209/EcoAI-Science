# F14cm：MCP 演练服务自动端口与结构化案例

从main8d369a9b6fa0dd5645f5df6679e7651c157c0987开codex/mcp-fixture-parity，补F14cl已实际复现的两项共享演练服务差距。固定DAWN参考仍f8f0caabc0ba138c389b3b1edf1cc618c55acb42。本片不修改生产MCP客户端/UI算法，不将演练服务问题冒称客户端功能缺失；正式App、配置、凭据、科研数据均未使用，无推送发布。

scripts/mcp-test-server.mjs恢复非空配置且finite>=0时启动HTTP，0交由OS分配端口，就绪日志报告实际server.address().port；缺失/空串/空白仍为stdio。large-case-cards保留原文本，同时返回与文本42条完整一致的structuredContent.result；普通搜索不添加该字段。原本仓multi-block-case-cards的非JSON长诊断、DESeq2文本及结构化Mantel对象正文逐字节保持。其余工具/legacy/只读注解/认证/可靠性/图廊分支均未改。

新tests/scripts/mcp-fixture-parity.test.ts通过真实SDK/stdio子进程/HTTP服务验证六例。先跑既有5文件74项通过；旧源码上新4控制通过、2预期失败，总78通过/2失败/0跳过，9.99秒：结构化列表undefined与端口0无HTTP就绪，私有根清除。测试字节随后冻结，未削弱预期。补丁后同组80项、类型/凭据扫描/完整构建16.43秒通过；扩大相邻认证/请求/只读/结果覆盖后，最终Node103项/10文件及UI14项/1文件、类型/凭据扫描14.79秒通过。完整构建使用相同最终fixture字节，后续仅E2E启动方式改变，不涉及App构建输入。

e2e/case-cards.spec.ts移除先预占再释放端口，实际请求HTTP0，累积stderr并等待含完整正端口的行后建立配置；保留所有卡片、预算截断、图片、选择、历史/重启和向导断言。完整实际Electron五场景5/5通过，29.10秒，0跳过/重试转绿。大结果、混合块、同会话历史、路线向导与原案例均实际验收；八个父进程exit0/no signal、三次真正重开，关闭返回和异步清理完成，fixture及外层根移除。进程结论仅限记录到的父进程，不是瞬时后代普查。父任务查看了大结果及多块卡片重启后截图。

外部运行器原来只搜索退出*.json，实际为*.jsonl，导致早期receipt.exitEvidence=[]；原始八份JSONL完整，已直接解析核验并另存branch-desktop-exits.json，后续汇总改读JSONL。初次后处理还误只要求shutdown-sync-complete，实际MCP走shutdown-async-complete/drained，已按原始事件纠正；不是产品关闭失败。未扩大超时、删除断言或用重试转绿。

实际执行HEAD为计划/红灯头c36e5569，两个实现文件当时未提交，依靠frozen-inputs.json三份SHA关联后续实现提交，不能混称受测HEAD为实现提交。独立只读审查确认固定参考语义恢复、本仓多块正文保持，红绿/103+14/五实际场景及八正常退出有据，无阻断。证据根 /Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14cm 保存源码起点、红绿JSON、类型/构建、实际桌面截图/JSONL、冻结连续性及审查结果。

本机确定性模型和自有MCP服务不证明外部模型/远端真实云服务、其他平台、系统钥匙串或打包/发布全部门禁。原未知MCP晚释放原因继续保持开放，后续通过样本不是根因修复。下一步本地main复验后仅登记该MCP来源并解析F14cl候选，其他900行及旧嵌套接受/矩阵外记录/原两边界不动；来源待证据18→17不是功能数或整体完成率。goal active。

main复验完成：四次分支提交以94e20189d4c48a3961f66b942470556c3acd77f2合入本地main；直接main的Node103/10、UI14/1、类型/凭据扫描/完整构建全部通过，16.83秒；完整五实际桌面28.63秒通过，0失败/跳过/重试转绿。八正常父退出、三实际重开，原始JSONL均记录异步drained/complete和关闭返回，父PID均不再存活，私有根移除；本次汇总已正确收集16份App/退出JSONL。三份当前源/测试SHA同分支冻结字节，未混称旧执行头。

分支/main比较628个dist：626个原字节相同（含全部UI/preload），主/子bundle仅956/379处精确共享依赖路径前缀不同，限定替换后整字节相同。main受保护额外evaluate-current-api.js原SHA及inode保持。候选只更新MCP来源，计数588相同/291消费者/5参考无用替代已读/17待证据；其他900行、旧嵌套接受/evidence、旧矩阵外记录、raw和原两边界不变，F14cl候选保留原reason/evidence并新增main修复解析。新回归与E2E启动改动在901来源池外另记，不多减来源数。待收尾只读复核后原字节备份/原子登记及托管归档。

收尾已完成：独立只读复核直接核对main原始JSONL和候选保持，无阻断；旧canonical原字节备份后原子接续，MCP来源18→17及F14cl候选解析已登记。所有本轮应用/SDK探针/外层私有根清理，审计工作树恢复；功能树已managed archive，attachment为archived_worktree、物理路径及Git worktree条目均不存在，codex/mcp-fixture-parity分支42573783保留。最后两计划项在实际归档后勾选，实际源码验收头固定94e20189，随后仅文档及运行头元数据更新。最终状态见外部f14cm/final-state.json；整体goal active，无推送发布或正式App变更。
