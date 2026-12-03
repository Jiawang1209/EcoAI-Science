# F14m 新任务 provider 偏好（已合本地 main）

基线main a458db6d，参考固定DAWN f8f0caab，独立codex/new-task-provider-preference。非秘密设置model.newTaskProvider保存用户明确接受的provider意图，新目录稳定提升其native agent；保留registry声明、既有会话路线及批准方案冻结模型。旧资料无偏好且只有自动agent时回退最近配置的可用key；手写native保留原序。

按发起次序追踪全局provider intent、每provider凭据generation：旧验证、删除前/替换前结果不能覆盖新意图/复活红字；SDK会话切换成功才更新偏好，硬验证失败不提交，soft未能判定保持原保存key并提示契约。持久化失败保留实际会话和本进程偏好、日志说明，磁盘旧偏好不被冒充成新值。模型目录await后按凭据/连接/任意native同provider所有权核验，成功或错误的过期结果均作废。前端loadProviders按请求代次拒绝旧成功/错误；普通native及ACP转内置模型成功后刷新目录。

基线3文件17项通过。新后端9项先失败，前端最初通知atom名称错误先修夹具，再取得2项真正竞态失败，最小实现后11项通过；目录删除后迟到错误新增1FAIL后修复。类型检查先修新测试askOnce联合目标的窄化（非生产错误），相关29项/类型/构建通过。独立审查发现3个新增P2和1个原竞态未封完整：删除偏好key仍提升手写agent、connection自动agent失去ownership被误当手写、ACP路径漏刷新、不同agentId但同provider声明在await期间到来未保护。逐项复现：Node红3项+ownership1项；再补hard新key借legacy fallback抢默认的1项反例后修复。ACP真实Electron仅临时去掉刷新行构建旧UI，后续任务请求llama而非已选deepseek，红1项；finally恢复源码并重建。所有原始日志均保留。

最终8文件81相关项（含批准方案冻结）/类型/完整构建通过；独立4文件61项复核通过，四项问题关闭，无新增P0/P1/P2。9个真实Electron场景25.1s通过，覆盖原跨provider恢复/菜单/配key、真实UI加Groq后原会话保持deepseek、新任务实际请求Groq、关App重开后偏好保持、明确切换后新任务及ACP转内置立即新任务。新桌面初轮7旧项通过，新例失败因夹具预期Groq首模型写成groq-mock而实际目录首项llama-3.1-8b-instant；已按真实目录修正断言，不改模型选择产品规则。已目视最终截图。完整Node/UI 768文件7530项通过、10既有条件跳过，214.21s；6次分步提交以`da8d1918`合本地main，树`7e0bddb4`与验收分支一致；main类型/完整重建、81相关项、9真实桌面25.2s及当前index凭据扫描通过。

私有内存SQLite/合成凭据与本机mock HTTP，Electron夹具隔离且finally清理，不使用正式App数据。无协议/依赖/品牌变化，不推送发布。证据`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14m/`。终端/ACP/Jupyter及其余F14全池继续，不据本切片关闭总goal。
