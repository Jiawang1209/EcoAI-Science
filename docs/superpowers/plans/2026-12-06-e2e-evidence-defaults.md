# F14cy：端到端测试证据目录默认值

F14cw 当前完整 Node/UI、构建、凭据扫描及跨定义并发峰值均通过。普通 Electron 默认入口在收集阶段被 selection-chat-actions / unified-response-process 两份测试的顶层环境变量必填检查阻断，尚未启动 App；失败保留在外部 f14cw/current-selection。

设计：截图 helper 内优先保留 ECOAI_SELECTION_EVIDENCE / ECOAI_PROCESS_EVIDENCE 的显式路径；未设置（或空串）时使用 Playwright test.info().outputPath 的逐用例目录。仅修改两份 E2E 文件的证据定位，保留截图名字、实际操作和所有断言；不靠给默认测试额外注入变量掩盖问题。

- [x] 独立 codex/e2e-evidence-defaults 分支复现无变量收集失败。
- [x] 两个 helper 最小修正，无变量完整默认/normal/kernel/perf 选集核对。
- [x] 类型/凭据扫描/完整隔离构建；无变量实际两份 E2E、显式外部目录实际两份 E2E，核对截图落点、退出、输入不变和临时根清理。
- [x] 独立只读审查，多次提交合本地 main，复验两种路径；不构建 main，保持其 631 个原构建文件和保护文件 SHA/inode。
- [ ] 原 Node/UI 通过结果仅按未变输入连续性保留；完整普通 Electron、kernel、视觉/性能及最终整体审查仍待执行。恢复 audit 附着后托管归档，观察路径/Git 消失及分支保留才关闭资源。

不使用正式 App 数据，不推送发布；整体 goal active。
