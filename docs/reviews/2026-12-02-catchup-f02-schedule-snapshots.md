# F02 定时运行定义快照验收

2026-12-02。基线 `1c7da8fd`；分支 `codex/schedule-snapshots`。

- 新增调度检查旧实现 5 条失败：配置串用、旧版本误启动、旧 prompt 未保留、手动和到期构造器均未保留独立快照。迁移检查另 2 条先失败。
- 入队深拷贝完整定义，SQLite 可空 JSON 列保存；执行使用快照，无快照且 revision 不符则 `definition_changed`，同版本旧记录保留原 prompt。删除定义仍拒绝执行。
- EcoAI schema 18 → 19，列存在性保证幂等，旧记录保留 NULL，JSON CHECK 拒绝无效 JSON。只在临时 SQLite 验证迁移，没有对正式 App 数据执行操作。
- schedule/store/workbench/ACP 定向 17 文件、224 条通过；协议 2 文件、91 条通过；类型检查和完整构建通过。首次新增 E2E 的 unknown 返回值类型错误已用 ResponseOf 明确收窄并复验。
- 真实隔离 Electron 同次 9/9 通过（36.7 秒）：旧项与新项分别核对真实 sessions 表的工作目录和标题、IPC 权限以及会话转录中的原/新任务说明；同时回归积压、创建、筛选、成功/失败/取消。
- 自查：快照留在宿主内部，现有公开摘要不变，无新增协议和依赖；EcoAI 独有身份/品牌未变。使用假模型；没有真实供应商、SSH、内核、跨平台或安装升级验收。既有大 chunk、Electron reload 的 -3 日志保留，测试均通过。

证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-02-catchup/f02/`。F01 已合入 main 后定向 43/43 通过。
