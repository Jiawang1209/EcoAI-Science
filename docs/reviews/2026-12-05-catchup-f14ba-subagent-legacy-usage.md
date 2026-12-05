# F14ba 原始子任务的历史用量覆盖

基线main `4f42ed1e`，固定DAWN `f8f0caabc0ba138c389b3b1edf1cc618c55acb42`，分支codex/subagent-legacy-usage。外部证据 `/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14ba/`，最初探针另在f14z/raw-legacy-usage-probe.mts/json/log。

## 范围与实际反例

旧Pi会话真实存在、编排索引尚未建立时，原始createSubagentFollowUp、直接SubagentExecutor.续问和同call重试只积新轮input12/output8却未标旧历史缺失。Native标准启动扫描原本已markUsageHistoryLegacy，本片不把原始适配器缺口冒称Native冷启动漏洞。初始探针误用audit未构建dist得到MODULE_NOT_FOUND并清理，改用已验收main真实child才计业务反例；独立分支正式红使用该分支真实旧构建。

Node5项旧2失败3对照1.40s：终态meta/直接resume缺标记，新running无transcript和已有tracked epoch不误标。真实Pi先运行生成6行会话，再创建空索引协调器，5场景旧3失败2对照5.98s；三个原始路径实际成功执行、当前数值正确，但legacyHistory均缺失。tracked两轮24/16和fresh一轮12/8不标历史，对照通过。原始JSON保留实际请求/记录/预算；不是手造Pi历史。

## 最小实现与分支验收

按参考增加prepareTask和executor.resume两处既有store.markUsageHistoryLegacy调用及会话文件导入。prepare仅epoch0且已有终态meta或真实transcript；新建running记录不标。直接显式resume的epoch0独立覆盖。不改冻结scope/契约/输入版本检查，也不推算旧token/轮数或修改预算算法。

- 10组109相关Node测试3.33s通过；新5项覆盖实际持久化/新记录/已追踪对照/直接真实子进程。类型、完整ElectronCLIUI构建、凭据扫描均0。
- 新真实Pi5场景5.64s通过，共9个真实子进程。三个旧路径标legacyHistory及全部4字段partial，仅累计新轮12/8、knownTokens20/consumedRuns1；tracked保持24/16、40/2，fresh保持12/8、20/1，均不误标。cacheRead/cacheWrite无提供方完整回执，保持缺失与当前unknownEpochs/unknownRuns，不把SDK缺省0当观察到0，也不新增虚构历史计费。续问复用同一会话并在API上下文看见真实旧输入；重试新会话但旧记录SHA不变。输入SHA保持，重新读取编排state数值相同且文件SHA不变，测试自有15s控制器均未超时，私有TMPDIR/fixture根全清。
- 7实际Electron/Native/Pi生产控制41.51s，无skip/flaky；16正常code0退出/9真重启。契约5模式及当前/旧meta历史迁移两例保持，原索引backup/meta/输入产物SHA/legacyHistory和UI/API receipt不变、重启历史不重复。两迁移案例执行4→4/raw5→6/精确无工具辅助建议1，独立从产品源码system再复算；私有根全清。无F14ba桌面回归红，桌面是原本已保护Native消费者的生产控制。

Pi/桌面运行前生产源与构建指纹已保存并和运行后逐个相同，branch-source-build-continuity.json记录。source-continuity.json确认仅两处调用及导入的精确变换，其余运行/构建/资源路径不变。localhost仅确定性模型边界，真实Pi会话/宿主计量与Electron链被运行，不宣称外部模型质量或跨平台验收。

独立只读审查无Critical/Important/Minor待改项，核对源码、调用链、红绿日志/JSON和源/构建连续性；未亲跑测试/构建/桌面，未检查截图。main复验待补；不推送发布、不用正式App配置/凭据/数据，完整目标active。

## 本地main复验

4次分步提交7af2e39e/627c5b07/50aac31e/2b533c20，以00324e10合main，合并树79d1a225与分支一致。main109相关测试3.09s、类型/完整重建/凭据扫描、新Pi5项6.26s及7桌面生产控制41.59s通过，无skip/flaky。Pi9个真实子进程，三个旧路径的legacyHistory/4字段partial和仅新轮12/8/20tokens/1run保持；tracked24/16/40/2与fresh不误标。真实旧会话/API前文、输入SHA、持久化数值与state只读SHA保持。桌面16正常code0退出/9真正重启，原索引backup/meta/输入产物SHA与UI/API receipt/历史保持，两迁移案例执行4→4/raw5→6/精确无工具辅助1独立复算，私有根全清。

main运行前源和UI入口与分支相同；原始主/子bundle分别仅共享依赖相对前缀956/379处差异，精确归一后字节一致，main-build-comparison.json保留原始SHA差异；运行后再次匹配各自运行前指纹。独立复核无待改项，本片关闭，继续工具说明和完整来源/功能/资源/构建公开入口矩阵，总goal active，无推送发布。
