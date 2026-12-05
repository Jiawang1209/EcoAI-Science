# Runtime consumer checkpoint

基线 main de4cf0f1，固定参考 f8f0caab；沿用剩余来源审查计划，在既有独立 codex/remaining-source-audit 工作树顺序执行。不改产品实现，当前差异先以真实调用判断是否缺功能；确认缺口才另开功能分支。

- [x] 读完 remote-terminal/run-overview/task-tools/child/MCP 客户端5来源23hunk，区分品牌/别名、历史兼容、强化路径及退出/重定向保护。SSE SDK的_commonHeaders会合并requestInit，不能仅凭包装写法推断丢失鉴权。
- [x] 新增HTTP/SSE需认证回环验收，真实GET/POST/工具调用携带Authorization和自定义请求头，缺认证的负对照必须被服务器拒绝。4项初轮全部通过，说明已有能力，不宣称产品修复或伪造业务红灯。
- [x] 类型/构建/凭据检查，MCP/远程终端/子任务/总览相关单元及真实子进程验收，实际Electron回环SSH/资源/退出/MCP控制；owned临时根及finally清理。
- [x] 固定源SHA和具体消费者/SDK输入，记录局限与全部当前结果；仅提升有对应证据的5来源索引，其余来源不自动闭合。
- [ ] 独立只读审查后本地合main、重点复验和构建/输入连续性比较，审计工作树接续。总目标active，不推送发布或使用正式App数据。
