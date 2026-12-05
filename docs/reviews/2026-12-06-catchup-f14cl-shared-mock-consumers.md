# F14cl：共享模拟服务当前消费者与 MCP 待补项

从 main f884c2eda2a3fb13b52b3b1bfe20f614417becd3 继续，固定 DAWN 参考 f8f0caabc0ba138c389b3b1edf1cc618c55acb42。上一轮F14ck已有实现、main验收和资源关闭的实际进展。本轮复用codex/remaining-source-audit，只修改审计文档，不修改产品或测试源码；不使用正式App/配置/凭据/科研数据，不推送发布。

完整核对八份差异。fake-release-feed仅十种资源文件名的品牌不同；fake-acp-agent增补once/显式偏移日期和工具schema报告；mock-inference-server保留EcoAI暗号/key check，接入任务契约、技能检索及可取消等待；mock-science-batch按本轮真实Bot角色名册选ID、按call ID关联结果并拒绝缺失/歧义/空ID，原agent默认和增量/并行模式保留。三个本地独有helper为锁定minimatch兼容、当前轮技能检索、任务契约模型决策，不代替实际工具效果和宿主验收。逐来源调用者与范围见外部current-consumer-classification.json。

当前审计树22文件155项Node、类型检查和凭据扫描全部通过，54.03秒，0失败/跳过。包括真实ACP进程/协议/模型发现、定时工具、旧glob/现代ESM/有界模式、模型方案/压缩/标题/场景选择、实际Native/Pi工具及契约/批次消费者；不是全库或所有模拟服务器API的完整覆盖。

四份桌面spec的10项实际Electron通过，50.25秒，0跳过/重试转绿：两技能检索/读取与恢复、五契约模式、两日历/真实ACP→MCP定时工具、一Bot科研批次及历史复用。另一个只读Pi排队退出场景7.29秒通过：四个实际Pi等待请求被退出中断，第五个未启动；active清空，consumedRuns保持4，四个观察到的Pi均消失。合计11个不同桌面场景、17次正常父进程exit0/no signal、6实际重开，fixture及外层根清理。进程结论限于记录到的父进程与该四个Pi，非瞬时脱离进程普查。父任务查看执行契约回执及280px暗色科研验收/历史复用截图。共享确定性模型不证明外部模型行为或科学质量；原未填真实API key状态警告仍在。

本轮未重复构建。实际运行审计树的既有dist与F14ck当前main完整重建核对：除main/child及未执行的evaluate-current-api.js外，626个dist文件（含587 UI及preload）原字节相同；main/child原SHA不同，仅956/379处精确共享node_modules路径前缀，限定替换后整字节相同。不同的忽略文件evaluate-current-api.js未执行或作为接受输入；main该额外文件原SHA cfa3c49560be7d710149694d68caeb0760145909c711fae4aaeaa7e057fb4d74及inode468618666保持。main另有两个.DS_Store元数据文件，不参与运行时接受。所有运行时dist差异有据，不把规范化相同称原始字节相同。

实际fixMinimatchCompat另在拥有的依赖副本验证：首次更新1/再次0，CommonJS callable及glob的_glob/Symbol.match钩子可用，ESM字节保持；非锁定版本在写前拒绝，共享依赖未改。fake-release-feed则与F14ck实际main执行时Git blob完全相同，复用115.90/107.09秒真实ZIP下载/生产换包与错包拒绝证据，不称本轮新打包或重跑物理更新。

第八份mcp-test-server仍待修复。实际SDK/子进程对照：当前DAWN_MCP_HTTP_PORT=0进入stdio，固定参考启动HTTP并公布实际分配端口，实际echo通过；large-case-cards当前仅文本，参考另返回structuredContent.result，与文本42条案例一致。本仓multi-block-case-cards两文本块和独立structuredContent.matches阳性保持。两项是共享演练服务/覆盖范围缺口，不冒称生产MCP客户端或卡片功能缺失；下片独立分支写红灯后补齐并保留较强本仓场景。

诊断错误另保留：初次清单对本地独有文件git show失败，改由固定ls-tree明确absence，该盘点错误记于source-start；minimatch探针误调用现代导出没有的legacy.makeRe，改核验真实Minimatch.set中的Matcher；MCP探针误把大结果总数写成2，实际40个未推荐加2目标项，按原始返回修正为42。三者不是产品故障；两探针的原始失败及修正对照在外部f14cl证据根。

候选只追加七来源当前消费者记录，待证据25→18，是来源索引数而非功能数。其他894行、旧嵌套接受/矩阵外记录、raw588/271/35/7、固定901行、原两开放边界及旧已解析候选保持，新增MCP候选尚未修复。未关闭全部公开模式、平台、打包、真实模型或系统钥匙串门禁，旧MCP晚释放原因仍未明。证据根为 /Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14cl，保存完整差异/8源SHA/155项/11桌面/退出/构建连续性/实际协议及候选。待独立只读复核和本地main检查后原子登记，goal active。

独立只读审查通过，8c1bcfcb审计提交以0bfec4706a0e8f019339dff775eeb4eba28488cf合本地main；直接main的155项/22文件、类型检查、凭据扫描全部通过，49.90秒，0失败/跳过，私有根移除。与审计实际运行头相比只有三份文档改变，八源及全部产品/测试Git对象保持。main未重复构建或再跑Electron，桌面结论仍明确指审计树的11场景及已核验构建连续性；不混称新main桌面运行。最终候选保留MCP行原状及两项待修，原有接受/边界不变，待收尾只读核对后原字节备份并原子接续canonical。

收尾只读复核通过，canonical已在原字节备份后原子接续，七来源当前消费者正式登记、待证据18项；MCP候选仍未修复，下一片独立分支继续。实际main检查头固定0bfec470，最后仅三份文档和运行头元数据更新；自有副本/探针/应用临时根均已清理，审计工作树保留接续，无新增待归档功能树。最终状态见外部f14cl/final-state.json，整体goal active，无推送发布。
