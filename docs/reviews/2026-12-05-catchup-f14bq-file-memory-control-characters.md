# F14bq — 损坏文件导航记忆的恢复

接续5765531f和118来源队列。37项产品预检中确认file-memory遗漏，另36项继续deferred。独立codex/file-memory-control-characters：设计deda0b39、实现4c78219e、注释对齐e538abc2。产品仅恢复清洗谓词的C0过滤及相邻说明，不改后端授权或持久化协议。

## 红灯与修复

固定f8f0caab过滤路径C0字符。EcoAI最初f8994471和8bdf8225父版本均未含C0过滤；8bdf8225增加normalizeFilePath保留POSIX反斜杠和Windows语义时沿用了既有遗漏，不能将首次删除归因于该提交。App实际从清洗后的selected/directory恢复文件与导航；损坏记忆中的NUL路径会触发readBrowserFile和browseDirectory，即使后续目录失败回退仍能显示正常文件。

原6文件24项通过；新增全部32个C0字符、三种记忆字段的过滤用例及有效POSIX/Windows/遍历控制后，25控制通过、32真实失败。真实Electron新增用例只在私有localStorage写坏记忆，主进程被动记录原IPC后原样调用原handler：确捕获2次NUL请求（readBrowserFile、browseDirectory），正常CSV仍能打开且源字节不变，最后无坏请求断言失败；原4项桌面控制通过。保留red报告、IPC JSON及清理回执，不把fallback还能使用误称没有缺口。

修复恢复C0正则检查，并保留规范化后的..判定。各字段独立丢弃，根和有效项保留，当前owner/pending debounce/legacy fallback不变。POSIX字面反斜杠（含反斜杠包围点点的字面文件名）和Windows drive/UNC规则没有退回参考的笼统分隔判定。

## 分支验收

最终e538abc2已提交后运行6文件57项，零失败/跳过；类型、完整构建、凭据扫描通过。初次修复4c78219e的57项/5桌面亦通过，随后仅对齐注释并重新完整验证，原证据保留，不累加成额外独立用例。

最终5项实际Electron全选通过（13.40s，零跳过/失败/重试转绿），5次正常退出、指定关闭异常为零、私有根和夹具清理。新用例坏IPC从2降到0，原handler响应未改、真实有效browse和CSV预览通过，源CSV保持；原POSIX反斜杠、跨owner/规范目录/短窗口和真实回环SSH控制同时保留。已检查实际恢复截图。Windows是字符串路径测试，不冒称原生Windows验收；回环SSH/程序CSV不当外部服务器或科学准确性证明，正式App配置/凭据/研究数据未作材料。

最终桌面运行前后2033 NUL安全输入/587UI/5产物相同，2033均与e538abc2 Git blob一致。全量采样点在最终unit启动之后、desktop之前，不声称unit启动前已采样。744入口解析37个预检target共174条emit边，只接受file-memory的App一条入边及真实恢复调用，其他173边仅定位，36来源不自动提升；type-only/计算路径/所有导出不据此接受。

证据目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14bq/`。当前需独立只读审查、合本地main并原57/5及完整构建复验后，才更新file-memory一行新SHA，候选预期117；来源数不是剩余功能数。总goal active，不推送发布或替换安装App。

分支阶段新独立只读审查无产品或测试阻断，核实际IPC完整透传、C0与规范化守卫、57/5结果、输入身份/退出/清理及截图。审查指出P3历史归因问题；已独立git show确认最初实现及8bdf8225父版本都无C0，设计/报告已改为尚未跟进固定参考的规则，不归因于最近提交删除。main尚需复验后才更新来源。

## main复验与接续

5ef0e4fb经9961c99b合本地main。原6文件57项、原5项实际Electron再次全部通过（13.40s，零失败/跳过/重试转绿）；5次正常退出、指定关闭异常为零，私有根及夹具清理，原始CSV保持，坏IPC仍0。类型、完整构建和凭据扫描再次通过。

main桌面前后2033输入/587UI/5产物一致，2033全与9961c99b Git blob匹配。feature/main的2033输入与587UI相同，CLI/preload/MCP三产物原字节相同，main/child仅固定依赖前缀956/379处差异，精确替换后全字节相同。审计工作树已ff接续并完整重建，2033/587/5均与feature原字节相同，后续不会沿用旧导航代码缓存。

候选仅file-memory一行更新当前SHA/证据状态，其他900行保持，包括CSV解析140/6及凭据73/15已有验收。状态586字节相同、198当前消费者、26仅差异、91待索引，pending117；raw仍586/269/35/11，其他36个src来源继续deferred。canonical目前118，最终文档提交后备份再原子替换，实际runtimeAcceptanceMain固定9961c99b，后续文档头单列。功能工作树将在重新附着审计树后托管归档，最终回执/路径与分支状态见外部final-state和feature-archive；当前不提前宣称已归档。总goal active。

后续实际收尾：b1c92a36文档已合main，重新附着审计树后托管归档完成。附件为archived_worktree，功能路径实际不存在且不在git worktree列表，分支保留b1c92a36，回执见feature-archive.json。最后只补归档状态，产品/测试/产物字节保持；canonical将在本次文档提交后备份替换，外部final-state记录终态与最终文档头，真实验收提交仍9961c99b。
