# DAWN 最新提交跟进复核（2026-12-12）

## 上游状态与范围

本轮从 EcoAI 本地 main `57893153` 开始。08:02 初查、08:21 及 08:30 再次实读 GitHub origin/main，DAWN 均为 `0154a712ca7c5dd89151f36ff05998974d8c6f37`（2026-12-11 发布 1.1.1），未有新提交。本轮继续复核 f1d1bd05 并发导出、e199a75b 附件及搜索/socket 上限、1e966a34 调度去重/有界表格读取，以及前轮已迁移的图库与文献源传递路径。语义对照未发现新的上游功能缺口；发现并关闭四项双方共有的边界缺陷。

## 独立分支与本地合并

| 分支 | 提交 | 修复 |
|---|---|---|
| codex/attachment-reference-boundaries | 926709ac | 完整附件引用匹配；前缀名调序、移除、重复引用；保留同名 FIFO、保留词文件名和脚本包/粘贴保护 |
| codex/table-review-read-errors | c60c35ca | 有界 readSync 错误不再伪装成空数据；审阅保留逐行 diff 并明确摘要读取失败 |
| codex/gallery-library-selection | 5cfc043b | 延迟的旧图库编辑/读图结果不污染后来的选库；A→B→A 仍过期；保留已完成数据库编辑 |
| codex/attachment-rollback-ownership | 16f2cda9 | 批次独占创建；回滚核验原批次、父目录身份和 canonical 路径，保护替换目录与既有撞名批次 |

各项均先复现、修复、定向运行、独立只读审查，再 fast-forward 合入本地 main。当前生产源码验证头为 `16f2cda904c52b0258766bb602c62772081c8b9a`。

## 直接失败证据

附件：两屏六场景业务 red-v2；实现审查发现内核保留词兼容问题后补六条 unit red 并修复。
表格：真 Git unit 报 undefined；实际 Electron fileDiff red-v2 缺失 table 错误字段而 diff 保留。
图库：八个延迟结果组件场景 red，四个不切库正例通过；实际 Electron red 在新库内错误回填两个旧库卡片。
回滚：五条真实临时文件系统用例 red、自己的正常回滚正例通过；实际 Electron red-v2 显示替换目录文件被误删。

探索性夹具错误单独保留，不算业务失败：首次 welcome 附件误取 fixture 工作区、Electron evaluate 的 dynamic import 不支持、jsdom 缺 IntersectionObserver、IPC 错误的过严文本定位。每一项纠正后均再次取得真实业务 red，未覆盖原记录。

## 验证结果

附件定向 unit/composer 79/79，Electron 附件/home/发送恢复 21/21；表格定向 104/104、Electron 7/7；图库组件 32/32、邻近阅读测试 25/25、advanced-literature Electron 6/6；回滚/storage/reference 33/33、最终附件及发送恢复 Electron 14/14。每分支 typecheck 和完整构建均通过。

最终源码 `16f2cda9` 的完整 Node/UI：948 文件，8,697 通过、0 失败、22 条原有条件跳过（逐项身份与前轮相同），363.32 秒；干净工作树。该头的类型检查及完整构建再次通过。同一干净源码头重新构建后，七份受影响 Electron 文件统一运行：35/35 通过、0 失败/跳过/重试，89.47 秒；包括全部新回归及原附件/首页/失败恢复、CSV/有界审阅/预览错误、文献导入/提图/手动保存/讨论/Word 导出。

## 边界

本轮不把前一轮普通 E2E 的历史全量结果当作当前源码全量绿灯，不声称重新跑完全部普通 E2E 用例或真实 Python/R 内核、跨平台、付费供应商和科学结论验证。图库 readLiteratureFigure 已开始的后端 materialization 仍沿用上游任务身份，本项保护过期导航/讨论续行；回滚的同步身份检查并非针对任意持续 native 并发置换的原子事务。

## 工作区和证据

全部构建/测试使用本轮新建的独立 worktree、私有 HOME/TMPDIR；正式 App 配置与数据不作为测试材料。main 原 dist 631 个文件在本轮核验中 SHA256 全部保持。原 audit checkout 的既有忽略产物不清理；清理边界仅限本轮自建根，并保留独立分支；实际移除状态单独记录在外部 `cleanup-receipt.json`。

外部完整回执、JSON、失败 trace 和成功截图位于 `/Users/liuyue/.codex/audit-reports/EcoAI-Science/reference-followup-20261212-080216`。具体依据：[附件引用](2026-12-12-attachment-reference-boundaries.md)、[表格读取](2026-12-12-table-read-errors.md)、[图库选库](2026-12-12-gallery-library-selection.md)、[附件回滚](2026-12-12-attachment-rollback-ownership.md)。未 push、发布或替换安装 App。

本报告为生产代码验证头后的纯文档提交，不改变被测源码。
