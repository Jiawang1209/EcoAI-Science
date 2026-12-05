# F14ao 旧团队恢复的历史用量覆盖

固定参考f8f0caab中Native恢复分支已有epoch0 markUsageHistoryLegacy，本仓缺失。旧team.json/current已有turns，但register新建epoch0 totals时partial为空，公开UI错误表示尚未结算而非历史未覆盖。

采用已有store标记；仅idle、turns>0且epoch0。保留coverageVersion2、input/output/cacheRead/cacheWrite四项、现有数值、预算与后续累计。没有新协议/配置读取/旧token回算。

## 反例及验证

- baseline用量合同14通过。
- 实际Native/Pi恢复旧Team/旧Bot/新成员/已有epoch账本。修复前2失败2通过，失败精确为缺legacyHistory/partial。首轮测试把动态elapsedMs当固定预算比较，夹具更正后才计2业务红例。
- 真实Electron公开subscribe/getRunOverview旧Team/Bot均失败，9.43s；实际source live，0新HTTP、源team和输入保持，4正常进程退出。
- 修复后7文件69项3.00s通过：新Native4项与累计用量、overview、context、Native观测、观察者、UI投影。实际旧Team后续Node NDJSON child结算17个已观测tokens；四项partial仍在、UI显示至少12输入输出tokens，真实停止/重开仍保留。一次新增断言用了中文而默认语言英文，改为接受实际双语，不计新生产问题。
- 类型、完整Electron/CLI/UI构建、凭据扫描通过；已有direct eval/大chunk提示保持，非新错误。最终类型复验通过。
- 完整3真实桌面34.67s，无skip/flaky，8正常退出/5真实重启：两新恢复用例（每例2次重开）与已有两轮用量/上下文/owner切换/磁盘只读界面验收。旧成员legacy/partial持久、新成员不污染、预算持久记录一致，0额外请求、输入/team哈希保持、私有根均清理。
- 独立只读复核无actionable findings。新桌面主要验证API字段，不声称其截图证明旧历史标签；后续实际child只覆盖Team，Bot验证恢复路径。初始预算不虚构历史计费，before/after比较从恢复后开始；生产标记不接触budget。

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14ao/`，含红/绿日志、实际HTTP数/公开快照/哈希、进程退出/清理、review与runner。正式App/凭据/研究数据未作夹具。待本地main实际复验后补最终收据，总goal active，未推送发布。


## 本地 main 最终收据

四次分步提交832c2a3f/704bc76c/142bd9a9/4e1f22f8，以381368d3合本地main；合并树36bcd618与分支一致。main69项3.83s、类型/完整重建/凭据扫描以及完整3真实桌面34.66s通过，无skip/flaky。8正常退出/5真正重开、公开旧Team/Bot的四字段历史未知/新成员零污染、预算持久一致、源team和输入哈希保持、恢复0额外HTTP、全部私有根清理再次核对。Native SHA256与分支一致，local-merge.json保存。此功能切片关闭，完整来源/消费者/构建资源矩阵与总goal仍active；无推送发布。
