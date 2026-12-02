# F10 子任务生命周期、控制和持久恢复设计

承接用户已批准的第四批协作执行链和逐功能分支/本地合并授权。基线 EcoAI `b106906a`。冻结对齐点 DAWN `f8f0caab`；本轮以独立生命周期实现 `e8a90d6f` 和竞态修复 `8dc48839` 为基础，再核对当前版本的适用生命周期修复。F11 冻结交接/预算/协作视图、F12 科研契约/证据验收、F13 流水线仍逐项推进，不用导入未接线模块消除编译错误。

选择父会话作用域 OrchestrationService，包裹已有普通 Subagent、Team 和 Bot 执行器；Pi 保留转录所有权、Team 保留 DAG/attempt、Bot 保留产物锁。继续分别扩展三套关闭/恢复规则会分叉；整体重写执行框架会破坏已有可靠性，因此不采用这两条路线。

共同身份包括父会话、后端地址与成员代数，稳定 hash ID 防跨父串线。每个父会话默认共享4个活动名额，每个子级串行；原单批8任务等上限保留。状态区分 idle/queued/running/completed/failed/cancelled/interrupted；epoch 阻止迟到结算覆盖新轮次。completed 只表示后端返回，不代表科研或产物验收。

新增 sessionDir/orchestration/state.json（version、ownerSessionId，原子替换、0600）。严格验证损坏/未知版本/归属冲突，不回退空状态覆盖原文件。消息按requestId去重且内容冲突报错，先持久化再准入。running 重开为 interrupted 并暂停，不自动重跑不明副作用；安全的未开始消息在父会话准备好后接续。旧 meta/transcript/team 格式保留，索引从权威身份重建；成员移除再加入使用新代数。

五个父模型控制工具：start_subagent 后台立即回执、send_subagent_message 排队续同一转录、list_subagents、wait_subagents（revision避免漏通知）、interrupt_subagent。区分排队和实时Steer；用户从旧子agent坞续问保持仅子转录语义。普通、Team、Bot 共用容量和取消；中断暂停剩余消息，新显式指令才继续。关闭同步封准入、取消队列和活动执行，等实际进程 close 后释放，重复close复用Promise；并发 stop/start 不跨生命周期复用旧控制器。

父结果通知采用持久outbox；只有当前Pi分支及磁盘JSONL同时存在稳定回执才确认送达。暂停/关闭期间不唤醒父会话，失败/中断不能冒充已完成，已落盘结果恢复补送不再次执行。只读 list/wait 可用于先出方案；start/send/interrupt 仍受现有权限/方案门约束。

沿用既有子任务chip和坞、Team/Bot界面；新增可观察协作总览属于 F11。TeamSnapshot 新增可选 orchestrationId，协议按 EcoAI 从8.43递增8.44，SQLite schema20不变。无额外依赖，不整文件覆盖 NativeRuntime 既有内核/终端清理或 F07—F09 UI。

验证覆盖父归属、容量/串行、epoch、取消/排空、磁盘失败、消息去重/恢复、当前分支磁盘回执、原生工具装配、普通/Team/Bot适配及实际子进程退出。隔离 Electron 使用本地确定性模型服务和独立配置/数据，真实运行 Pi、子进程和转录；不读写正式 App 数据/凭据，不推送/发布。
