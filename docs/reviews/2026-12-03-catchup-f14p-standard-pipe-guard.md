# F14p 标准日志管道关闭保护（已合本地main）

基线main adb34bd0，固定参考DAWN f8f0caab。新增18行standard-pipes helper和main导入/首条启动日志前调用，仅stdout/stderr的EPIPE逐流一次报既有安全文件日志；非EPIPE原对象throw，返回的卸载只移除自身监听器，既有全局异常/品牌/协议/依赖不改。

原构建与13项退出诊断基线通过。首轮Electron探针仅console输出，未证明OS错误，因缺预期日志失败，不能当崩溃复现。改raw标准流写入回调后，真实关闭父侧两个读取端，两个callback明确EPIPE，原版仍无弹框但缺每流关闭文件日志，此为desktop-direct-red真实差距。新增helper未实现时unit-red缺模块，不把它当实际OS红例。

最终7项helper测试含真实Node子进程对照：同样关闭OS管道，未安装guard由uncaughtExceptionMonitor记录fatal:EPIPE且exit1（monitor不改变退出策略），安装guard后双流各一次closed、IPC alive、无fatal、exit0。真实EventEmitter还验证重复关闭、三类非EPIPE错误身份保持、卸载保留原监听器及重复卸载。5文件31项0.749s、类型/完整重建通过，独立最终7项通过且无P0/P1/P2。

5项实际Electron桌面32.1s全部通过：新管道用例raw双EPIPE、文件日志各一次、无错误框、真实localhost模型请求继续、保存对话后重启恢复、fixture正常退出；另覆盖主任务单次/重入退出与两个Normal/EcoAI终端退出/重开。首失败截图/trace/JSON和最终closed-pipe-result.json保存在仓外f14p；不以Node失败推断观察到原Electron崩溃。本片未重复完整Node/UI或Windows标准句柄/Finder启动器，平台限制明确保留。

5次分步提交后合本地main并复验。所有App配置/DB/userData/技能/记忆/凭据均用既有私有fixture和合成数据，localhost假模型；子进程只清理本用例所有权，finally清除私有根。正式App数据未作材料，无全局设置/安装/推送/发布。证据目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14p/`。web-preview下载归属、ACP/Jupyter和其余差异全池仍开放，总goal active。

5次提交以e8342b7e合本地main，树376368df与分支220565af一致；main31项、类型/完整重建/index及3真实桌面24.3s通过（含真实双管道关闭/继续对话/重启和两类双终端退出）。保留分支/外部证据，F14p关闭，全池和goal active。
