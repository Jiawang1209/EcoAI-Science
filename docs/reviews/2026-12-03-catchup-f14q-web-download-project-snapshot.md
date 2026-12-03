# F14q 网页下载项目归属冻结（已合本地main）

基线main6e34be5b，固定DAWN f8f0caab。web-preview在will-download旁捕获项目ID字符串/undefined，done只读该下载快照；生产两行（增加const/替换spread）。URL、落点、字节、失败状态、无项目不记、sandbox/file守卫与身份/协议不改。

原构建/地址门11项通过。首夹具用了ProjectSummary不存在的id，导致无有效项目上下文；2失败后以已验证runner PID发送INT停止剩余，用退出finally清理；最初worker PID已结束无法停止，未扩大kill范围。原证据保留但不算产品红灯。修正projectId、断言两个ID为不同字符串，完成状态由真正DownloadItem.done捕获（不把已回收item异常当完成）。

正确夹具真实延迟HTTP/DownloadItem四例全红：A→B错误写B、A→无项目漏记、无项目→B额外记账、取消A→B失败账错写B。修复后四例9.1s全部通过，完整文件内容a,b/1,2核对、私有SQLite实际runs.project_id/status/has_error/terminal_reason核对。切换通过真实web IPC与WebContentsView完成，非人手UI点击；开始前等真实will-download+progressing，切后等新URL，再释放响应/取消，done后读同步账本。每测试自己的HTTP响应/活动连接/监听finally收尾，DB readonly并finally close。

地址门11项、类型/完整构建通过；独立地址11项/静态审查通过，无P0/P1/P2。原网页预览6项（地址/文件守卫/弹窗/权限/下载目录与账本）13.8s通过，合计10个不同桌面场景；4次分步提交后待main复验。本片未重复完整Node/UI，不把前片完整结果称成本片执行。Windows/Linux原生下载句柄未实跑。全部配置/DB/userData/下载只在私有fixture，localhost服务、无正式App数据/凭据/外网模型/全局改动/推送发布。

证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14q/`，首夹具失败desktop-red、真实四例desktop-corrected-red、通过desktop-green及ownership-result.json保留。ACP/Jupyter和其余完整差异池仍待审计，总goal active。

4次提交以b50c6705合本地main，树d0cb8b8c与分支4832e9a1一致；main地址11项、类型/完整重建/index及5真实桌面12.0s（四延迟归属+旧无项目不记）通过。保留分支和外部证据，F14q关闭，ACP/Jupyter与其余全池/goal保持active。
