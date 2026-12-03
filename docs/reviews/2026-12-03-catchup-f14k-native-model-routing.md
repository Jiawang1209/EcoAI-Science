# F14k Native 会话模型选择、恢复与提交屏障（已合本地 main）

基线 main `905fe224`，参考固定 DAWN `f8f0caab`。独立分支 `codex/native-model-routing`。仅私有根/合成 provider、凭据及 localhost，未使用正式 App 数据，不推送发布。

原 5 文件 75 项基线通过。新增跨 provider 持久化、恢复凭据与迟到 lookup 反例先 7 FAIL/4 PASS；加入 SDK 鉴权/设置 flush 提交边界后 11 FAIL/4 PASS。初次 flush 缺失测试等到超时，已改有界入口观察；首轮 green 的两项测试错误假定 stop 期间 start 会排队，纠正为现有明确拒绝契约后 7 文件 29 项通过。全部原始日志保留外部，未把这些测试夹具错误算成功证据。

模型明确选择使用 SDK persist，排空设置写队列及错误，并实际读回本会话 settings 的 provider/model。独立审查发现 SDK 启动设置损坏时后续 save 静默跳过且 drainErrors 已耗尽，补连续重试反例红 1 FAIL 后修复；活动 route 按 SDK 读回报告，保存失败仍拒绝成功并发 failed notice。恢复优先本会话当前转录分支模型，再读本会话隔离设置，首次回复前也可恢复。SessionManager 准入检查使用保存的真实 provider，旧 provider key 移除不阻挡新 provider 恢复。

每会话 owner/停止代控制 lookup；取消的 lookup 不阻 stop，迟到结果拒绝。进入 SDK 内部鉴权/写盘后设提交屏障，同会话第二次选择、发送、压缩、回退、配置变更和方案处理不交错；stop 排空已准入提交后才能新代，abort 不回滚已准入偏好。SDK/文件错误也排空再释放屏障。普通子 agent、团队已有动态 route getter 与准入快照，真实 Node 子进程和输出锁排队测试证明其等价/较强，保留；显式成员模型、批准方案冻结 route 不变。

真实 Electron 重启新例发现冷会话模型按钮仍显示旧默认（旧 6 项通过，新 2 项失败）。补未绑定 native 的持久化模型元数据读取，保留用量/上限未知；前端会话订阅完成后立即调用 loadContextUsage 同步模型缓存（原入口仅右侧概览打开触发），活跃会话和请求前缓存身份守卫防旧响应覆盖新选择。新增 UI 红 1 FAIL/2 PASS 后，4 文件 27 项通过。提交期配置守卫红 2 FAIL 后，相关 7 文件 91 项通过（最后增量另验）；独立 Node/UI 5 文件 64 项通过，前述 P2 已复核关闭。

最终8项真实Electron桌面21.6s通过，覆盖模型菜单/身份提示/跨provider首次回复前及有回复后的重启/后续真实请求与历史续接；已目视检查恢复后截图。修复订阅水合后新增3UI文件14项通过，并适配旧恢复测试的两次IPC请求夹具，加入订阅后实际模型断言。最后UI接入独立静态复核无新增P0/P1/P2。完整Node/UI 765文件7507项通过、10既有条件跳过，206.44s；6次功能分支提交以`70b95d77`合本地main，合并树`095305d1`与分支一致；main类型/完整重建、10文件106项、8真实桌面19.9s及当前index凭据扫描通过，不据定向测试关闭整项或总 goal。证据目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14k/`。未改变协议、依赖、品牌及身份；rehome 串行与新任务默认 provider 另片，F14 全池继续。
