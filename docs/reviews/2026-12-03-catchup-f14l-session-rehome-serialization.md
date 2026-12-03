# F14l 会话搬目录串行保护（已合本地 main）

基线main03371f60，固定DAWN f8f0caab，独立codex/session-rehome-serialization。生产仅SessionManager 13行增量：每会话FIFO promise尾，操作开始重读最新record；前驱失败不毒化后续，finally只摘身份相同的尾。不同会话不串行。entry/排队执行前/stop收尾后核对既有关闭准入，防退出时移动目录后才发现不能resume。其余原有远端/non-native拒绝、同路径no-op、停→搬→库→resume、EXDEV处理、保存模型恢复与存档/授权保护保留。

基线2文件43项通过。新增4项私有真实文件/内存DB/可控runtime反例先3失败1通过：三连移动抢跑、失败后继续的执行顺序、shutdown仍移动；不同会话原本可并行。最小修改后4文件48项通过；全部会话与公开工作目录接口12文件116项、相邻UI2文件7项、类型/完整build通过。独立审查4文件12项通过，无新增P0/P1/P2；另独立真实目录+内存DB+公开backend的并发setTaskWorkspace实验，观测stop→start A→TaskStore A→stop→start B→TaskStore B，最终task/session/runtime均B，历史canary字节及已保存模型保留。

桌面初轮现有9项通过；新增直接IPC并发搬目录例的前端导航夹具未同步，从旧普通会话发话后找不到turns；再次重载后未展开third项目也找不到会话，第三次按钮名称还包含相对时间，精确名称匹配未命中；三次失败trace/截图均保留。夹具改为展开最终项目并打开同一会话后再发问，产品逻辑未为这些夹具问题修改。最终新增真实Electron用例2.8s通过，实际IPC三次并发目录移动后任务/会话最终路径一致，目录中的pi/settings只留在third，新请求保留原暗号及deepseek-v4-deep选择；已目视截图，连同原9项共10个不同桌面场景通过。

本片为会话生命周期局部变更，验证全部会话/工作目录服务及相邻UI、真实Electron；不把F14k完整7507项记成本轮重跑，也不宣称真实跨盘EXDEV或科学模型验证。私有根/合成凭据/localhost，fixture均finally清理，无正式App配置/数据，不推送发布。外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14l/`。5次分步提交以`56b87581`合本地main，合并树`365bcd45`与验收分支一致；main类型/完整重建、14文件123项、10真实桌面22.6s及当前index凭据扫描通过。新任务provider偏好与其余F14仍待后续。
