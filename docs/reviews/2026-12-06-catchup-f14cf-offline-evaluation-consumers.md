# F14cf：离线科研评估当前消费者验收

固定参考仍为 f8f0caabc0ba138c389b3b1edf1cc618c55acb42。本轮运行验收源码头为 107d0e01d59836c05201c34f4e3a82eca0dda449。本项为来源审计 checkpoint，复用 codex/remaining-source-audit；没有修改功能或测试源码，不把来源登记数量称为功能数量。

实际公开 `npm run evaluate:science -- OUTPUT` 在审计树正常完成，144.71 秒；本地 main 相同命令重跑完成，142.19 秒。均真正执行 npm 的 Electron 子进程构建、Node dispatcher、安装的 Pi SDK、Python/文件/Native/Team 与共享 localhost 模型，没有以 import 单项 helper 冒充公开入口。审计树 3526 个 tracked 输入前后一致；main 同样一致。main 观察到 251 个后代进程，其中 86 条真实 Pi entry，结束后所观察的 worker 均不再存活、各评估临时根均清理，外层私有根移除。

| 当前消费者 | 实际证据及固定差异 |
|---|---|
| evaluate-science-pipeline.ts | 公开默认链及五离线选项；基线单/多各 5 例、全部成功/无错误放行。保留本地输出占用、参数校验、取消/中断资源所有权增强，未退回参考的无保护写入。 |
| evaluate-science-incremental.ts | 10 行：共同故障、恢复、完全复用、输入/方法/产物/路线注记/环境改变；expectedBehavior/sourcePreserved/inputPreserved 全真。保留信号与输出保护。输入保留退出判据仍有后续缺口，见下文。 |
| evaluate-science-parallel.ts | 两对交替顺序、并发 1/2 共 4 行；另真停止恢复/取消各一行；完全复用请求为 0。真实数值、文件 SHA、路线投影和锁授权复算。不能由两对样本推出普遍加速。 |
| evaluate-context-handoff.ts | 两组真实 Pi：结果和权限相同；提供冻结交接后少一次上下文读取及模型请求。临时目录/信号增强保持；不将未知用量称零费用。 |
| evaluate-run-budget.ts | 实际无限制 3 次/限额 2 次，拒绝新增一次；重载 consumed 3/2、前两产物摘要相同。限额组确实少完成一项工作，不称质量提升。 |
| demo-subagent-steering.ts | 真慢工具期间 accepted、工具边界后 applied、重复请求不重投；第二任务取消后 interrupted，真实工具 PID 已死、没有后续副作用。 |
| evaluation-scope.ts | 本地独有文件，不在固定参考中。拥有临时根、逐资源清理、启动 marker、信号和 readiness 失败后的 pending 所有权；对应实际取消/故障回归。父宿主 lease 还有一次审计树的私有无效模型 Electron preflight。 |
| evaluate-approved-plan.ts | 公开 --approved-plan：真实 Native→冻结方案→Team→Pi，3 项宿主接受，重复执行新增模型请求 0，输入保持。 |
| evaluate-auto-arrangement.ts | 公开 --auto-arrangement：4 个确定性结构/roundtrip 案例，0 模型请求；不当作执行产物或模型规划能力证明。 |
| evaluate-arrangement-scenarios.ts | 公开 --arrangement-scenarios：6 个真实 Native proposal 场景，均记录方案，tasksExecuted=0，等待用户采纳。 |

剩余两个离线选项也通过：--mode-advice 12 行/0 模型请求；--research-fixture 12 行、5 个已知真值 qualified pairs，未知单位那一对为 incomplete/awaiting-info 且 executionStarted=false，没有伪造数据结果。research core/current-api/CLI 的其他分支仍待来源审计，不因 dispatcher 被调用而整体关闭。

审计树定向 35 tests / 10 files、main 定向 34 / 9，类型检查和 security:check 均通过，均 0 失败/跳过。两者差一例 owned invalid-catalog Electron 宿主 preflight，只在审计树运行，未触碰正式 profile 或凭证；main 未执行这例以保护已有额外构建文件。五个选项均由公开 npm 命令重新构建并运行，连同定向检查分别 51.62 / 46.77 秒。额外源文件 evaluate-current-api.js 的 main SHA cfa3…b4d74 始终保持。这里只重建公开命令所需 Electron 子进程入口，没有 UI 改动，也不声称重新做完整原生打包。

外部独立复算确认每组 10 个实际 numeric artifacts 的 n=5 / mean=3 / unit=m、复制产物大小和 SHA、预算启动/重载 3/2、交接相同结果/权限与少读一次、steering 两种终态。独立审查指出最初外部锁复核器只比字面路径交集，漏 wildcard 和取消行；旧复核 receipt 原字节保留为 before-lock-supplement，旧 AST 对合成 wildcard 冲突确实错误接受（有效红灯）。补 lock_check.py 后 7 个正/负控通过，实际六行全部 grant（含 wildcard、cancelled）均有 release 且无冲突重叠。独立审查先以只读 jq 得到审计树 51 grants 无重叠，后续脚本固化该证据。此为外部证据复核器修正，没有修改应用锁实现。

明确保留边界：本机 macOS、合成数据和确定性 localhost 回复，只证明软件执行链；不代表付费模型的科研质量或通用性能。baseline 输入保留口径为脚本显式故障注入后的准入输入。输出保护覆盖主报告和本次启动 marker，不能表述为任意已有辅助文件绝不覆盖；本次都使用新建专用输出目录。真实 SIGINT/SIGTERM 当前主要覆盖基线阶段，不能扩成每个嵌套阶段、慢机器或其他平台已验收。既有两项边界和 MCP 两次晚释放原因未知问题原样保留。

必修后续：增量评估记录 inputPreserved，却未将它纳入失败退出条件；本轮十行全部保留，不足以证明篡改输入会被命令拒绝。该静态判据遗漏列入独立功能分支候选，需先做负向复现、修复、实际运行和 main 复验。来源消费者登记不表示这个缺口已解决，更不表示整个 goal 完成。

证据根 /Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14cf/：source-start/fixed/完整差异、audit/main-offline、audit/main-entries、independent-report-check、baseline-lock-control、lock-negative-controls、复核器源码及后续 continuity/候选均保留。最初提取固定参考时，evaluation-scope 缺席导致元数据命令报错，随后按 local-only 记录，未修改任何源代码或扩大成产品失败。

拟关闭 10 条来源，其他 891 行对象、旧接受/缺席历史/outside 和原两项边界保持；901 raw 588/271/35/7 不变，状态为 588 byte-equal / 281 consumer / 5 reference-absence / 27 pending。十源当前摘要没有变化；下一功能候选另行追踪。独立收尾审查后才接续 canonical，整体 goal active，无推送发布。

独立收尾复核已通过：其他891行、901原摘要、旧接受/缺席/outside/原两边界及必修后续均核验；main六行51次grant也由只读jq再次确认全部释放、无wildcard冲突。文档合入本地main后，runtimeMain仅接续文档头，runtimeAcceptanceMain固定107d0e01。旧37条canonical保留原字节备份为f14z/current-consumer-queue-before-f14cf.json，按候选原子接续27条；最终实际接续与主/审计树洁净状态见外部f14cf/final-state.json。增量inputPreserved退出判据仍是下一独立功能切片，不能因本次登记而消失。
