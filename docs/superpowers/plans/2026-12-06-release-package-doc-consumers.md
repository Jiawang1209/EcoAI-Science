# F14ct：发布、主包与说明来源核对

> 沿用F14既有审计计划，用executing-plans及verification执行，复用codex/remaining-source-audit。若发现实际缺陷，单开codex功能分支修复；独立审查只读。

**Goal:** 为release.yml、package{,-lock}.json、CLAUDE.md和两份README补完整差异及当前消费者证据，保留EcoAI身份、旧验收和边界。

**Architecture:** 固定f8 Git对象完整差异/JSON路径比较；锁文件、命令和文档指向由当前源码解析，现有控制与自有源码副本实际公开只读命令验证。状态登记不等于发布/跨平台通过。

**Tech Stack:** JSON/YAML、npm、Git、CLI、Vitest、临时副本。

- [x] 冻结main/audit 6e9e95c8、901来源及主构建/受保护bundle；提取六份完整差异和锁JSON每项变化。
- [x] 审阅整个发布触发/矩阵/依赖/品牌/自测/产物清单/部分发布门，核对F14cs局部修复；主清单与lock根、依赖边、engines/overrides及脚本/bin逐项验证。
- [x] 完整核对README和CLAUDE变化、当前命令/本地文档/资源链接与兼容边界，不把品牌、生态定位和版本号差异当缺功能，也不以文本宣传代替运行验收。
- [x] 私有环境运行17项发布相关回归及包探针相关控制，类型/凭据扫描；不对源项目运行tag/网络推送/Actions或正式安装App；canary仅在自有临时仓库创建测试tag及向本机bare receiver测试push。
- [x] 自有导出中运行隔离配置/cache下的npm ci --dry-run --ignore-scripts --offline（只验计划，不称实际安装），实际发布核对和CLI帮助；保留原始输出/输入不变/私有根清理证据。若失败，保存原证据后调查，不自行重跑掩盖。
- [x] 独立只读复核六行是否均可限定接受，不足则保留pending；提交报告/台账、本地main同组复验后再备份/原子登记。
- [x] 核对其他895行、901摘要、旧nested/outside/四resolved/两原边界保持；main/audit清洁、所有源/测试/构建不变，无新功能树/包，自有根清理，整体goal active。

实际main接受bb01c6df：23项/6文件1.77秒、类型/扫描7.26秒、全8条fresh公开命令11.176秒通过。独立最终复核后接续六行10→4；原895行/901摘要和历史边界保持。resource-closure.json已观察仅原audit附着、自有根全清与构建/受保护bundle不变，才关闭上述资源项；最终文档接续不新增运行声明。
