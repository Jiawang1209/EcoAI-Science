# F14cy：默认端到端测试证据目录

F14cw 在9820f85b完整 Node 5831通过/22条件跳过、UI2586通过后，完整构建、凭据扫描及三定义实际调度容量补证也通过。继续默认 Electron 收集时，两份新增 E2E 文件因没有额外 ECOAI_*_EVIDENCE 环境变量在顶层抛错；当时没有启动 App，不是桌面功能失败。原失败保留在外部 f14cw/current-selection/default.log。

独立分支 codex/e2e-evidence-defaults 在0a75d9d0复现相同收集失败。300fb7c5仅修改 selection-chat-actions / unified-response-process 的截图 helper：显式变量保留，缺省或空串使用 test.info().outputPath 的逐用例目录；移除两处顶层必填检查。全部原操作、截图名字、断言和产品源文件逐字保持。

分支实际验收：

- default 与 normal 各1106个逐 ID 完全相同，专门 kernel6项与其互斥，perf3项；这是收集数量，不冒称实际通过。
- 类型检查、凭据全扫描、完整分支构建退出0。
- 不带两个环境变量实际运行原两文件8项，全部通过、无跳过/重试；16张截图在各用例输出目录，8次 Electron 正常退出，51.46s。
- 显式外部目录实际运行同8项，全部通过、无跳过/重试；16张截图在指定目录，缺省目录无重复，8次 Electron 正常退出，50.45s。
- 两次执行受检3634个文件保持，私有配置/DB/CLI/Jupyter/shell根清理；HOME不改，main原631个dist文件及evaluate-current-api.js SHA/inode保持。没有构建main或使用正式App数据。

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14cy/` 的source-start、branch-red、branch-selection、branch-build、branch-default、branch-explicit及branch-scope.json。最后一份通过原Git字节重建，确认仅两个helper改变；因此旧完整 Node/UI 的受检输入没有变化，但不把旧运行头写成本分支新运行。

独立只读审查逐字及原回执核对无actionable；本地main合并复验与托管归档尚待完成。F14cw整体普通Electron、串行真实kernel、专门kernel Electron、视觉/性能及最终审查仍未关闭；整体goal active，不推送发布。
