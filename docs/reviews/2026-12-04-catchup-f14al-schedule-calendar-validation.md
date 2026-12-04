# F14al 定时日期与时区合同

基线main `7e6b061d`，固定参考DAWN `f8f0caab`（b9cdd10d）。分支 `codex/schedule-calendar-validation`；受管理worktree路径为schedule-time-guidance。证据目录 `/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14al/`。

## 缺口与完整日期层

前轮从协议describe追工具消费者时，曾把F01已有DST/调度改进误认为严格日期校验已完成。实际recurrence仍用Date.parse接受新once/interval，everyDays只查日期正则，周期不限制安全整数/可表示范围；会将非法日历日归一化，无偏移日期时间依赖宿主TZ，0–99年Date.UTC补1900，日期边界可能RangeError或丢失毫秒。本记录明确撤回此前严格日期已保留的判断，不能把文案补齐当功能追平。

完整读取双方recurrence差异后，移入固定参考日期层，最终该文件SHA与参考完全相同。新输入严格ISO真实日期或带Z/offset的时间；周期限定安全整数及完整JS日期跨度；存量格式仍可解析，非法ISO日不滚到另一天执行。400年公历坐标处理0–99/BCE/边界本地日期，interval用BigInt计算跨端点毫秒，无可表示候选/非法参考时钟返回null。此前相同DST空洞/重叠及本仓scheduler排队、停止、整轮结算保护保持。

协议once.at/interval.anchor补describe；真实Agent使用的acp/tools独立schema也补UTC日期与显式偏移说明，修正四选一为可选六种计划。结构、品牌、旧DAWN工具名和权限门不变。fake ACP只在显式测试开关下回传tools/list实际schema、指定once.at，默认daily分支由原桌面回归覆盖。

## 红例与独立验证

原4文件48项基线3.73s通过。固定参考四组测试（invalid-calendar/calendar-years/date-range/timestamp-contract）SHA逐一记录并保持原样：旧57失败/45通过，共102项；根因涵盖真实日历、ISO输入、三种宿主TZ、literal年份、日期端点和跨跨度精度。修复后全部schedule、backend操作、快照存储、ACP定时/实际MCP网关及路径共11文件166项20.00s通过，类型检查/完整Electron+CLI+UI构建/凭据扫描通过。

新增两真实Electron红例6.23s：公开create接受全部7个非法日期/无偏移/非ISO/超大周期，update也接受非法替换；另一例实际ACP→stdioMCP→socket拿到once.at仅“ISO时刻”的工具schema。合法未来偏移及日期控制始终正确。一个前置夹具解析错误（正常fake回复跟在JSON后面）已单列保留；增加显式schema结束标记后两例均在业务断言失败，不把夹具失败算业务红例。

新公开入口验收检查7拒绝、非法update后原revision/at保持、合法offset计算的UTC时刻与date-only UTC零点、只有两个合法定义、私有输入保持及0新Native模型请求。实际ACP获取并回传工具schema，验证UTC/Z/offset说明和可解析例子、六种kind；真实MCP调用建成paused，公开恢复后nextAt精确为2099-12-01T00:00:00.000Z。此证据证明参数说明实际送达，不保证外部模型必然遵从。

独立只读复核无待修问题，确认源码及四组测试与参考指纹、create/update校验先于写库/revision、本地DST/scheduler保护未丢失；复核报告另做12个UTC年份探针通过，未改文件/未重复构建。完整11真实桌面43.62s通过，无跳过/flaky；新两例0 Native模型请求、正常退出11次和所有fixture/自有外层根清理核对。原排队、快照、整轮多次模型迭代/后续失败/真实取消回归保持；本地main合并复验待执行。

所有数据/凭据/模型端点为隔离夹具；未使用正式App或研究数据。## 本地main验收

4次分步提交 `304f7342` / `689f98ab` / `bbcebc55` / `5f7697de`，以 `071b1a50` 合main；合并树 `e4a46102` 与分支相同。main11文件166项20.12s、类型/完整重建/凭据扫描和完整11实际桌面40.67s通过，无跳过/flaky；4个生产/夹具指纹与分支一致，日期模块及四组测试与参考指纹仍相同。7非法创建/非法替换拒绝、原revision不变、实际MCP说明/paused创建/恢复后准确UTC时刻、源输入保持与新两例0 Native模型请求再次核对；11次正常退出及所有私有根删除。

本片关闭、保留分支和外部证据；完整来源/功能矩阵及总goal仍active，未推送发布或替换App。
