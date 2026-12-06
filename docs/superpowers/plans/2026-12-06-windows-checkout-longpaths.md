# F14cs Windows checkout longpaths plan

> 使用superpowers:executing-plans、TDD、verification和独立只读审查执行；已有授权为独立codex分支、多次提交、本地main合并，无推送发布。

**Goal:** package Windows任务在checkout前启用Git长路径，同时保留现有发布保护。

**Architecture:** 仅恢复一个Windows条件的前置Git步骤；新测试从实际YAML读取，真实命令只写自有配置和临时仓库。

**Tech Stack:** GitHub Actions YAML、Vitest、Git、Node临时目录。

- [x] 托管树codex/windows-checkout-longpaths从fd072a6f建立，记录固定池/主构建与受保护bundle身份；不重装依赖。
- [x] 新增tests/scripts/windows-checkout.test.ts：前置Windows条件及步骤顺序、真实配置/fetch/checkout深路径、现有矩阵/品牌/自测/secrets与发布门。先运行该文件和release-preflight/inventory/windows-branding，确认缺步骤两红与原控制绿。
- [x] release.yml的package.steps最前补name/Windows if/run三字段及注释，不动其他步骤；同组验证绿并分次提交。
- [x] 运行类型、凭据扫描、从实际YAML提取的隔离Git探针；核对内容/配置保持/退出与清理，不声称Windows原生或发布成功。
- [x] 独立只读复核；提交报告/台账后本地main fast-forward，同组测试/检查复验。记录源码/测试与构建连续性，不重复UI/构建。
- [x] 固定901池只更新workflow实际摘要并保留pending10及全部历史边界，新测试池外单列；独立候选核对后备份/原子接续。
- [x] 恢复audit附着、同步main后managed归档；观察归档类型/路径/Git条目消失/分支保留再关闭资源项，整体goal active。
