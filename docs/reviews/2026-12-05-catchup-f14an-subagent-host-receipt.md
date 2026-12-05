# F14an 普通子任务回父上下文的宿主回执

基线main64aa0ffb，固定DAWN f8f0caab（参考6f80f389），独立分支codex/subagent-host-receipt。证据目录 /Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14an/。

## 缺口与改动

普通异步子agent的OrchestrationDelivery已持久化outcome.receipt并确认送达，但Native.sendCustomMessage只把子任务output/error放进父上下文，父模型与Pi日志看不到宿主的完整验收判断。Bot后端result是另一消费者，既有F14v不覆盖此处。

沿用参考条件正文：存在宿主receipt时在原输出前附完整JSON，没有receipt则原正文不变。只改一个正文表达式，没有新增状态、协议、UI、凭据或文件读取；确认、去重、挂起、关闭及唤醒逻辑均未动，也不提升产物或重新计算验收。

## 可判别验证

既有delivery/task-executor基线18项1.90s通过。新增5项使用真实Native/Pi父会话先完成一次实际localhost推理，受控outbox提供accepted/blocked/invalid和legacy成功/失败；不执行子进程。三回执旧版失败、两legacy通过（最终红例2.90s）。活动父上下文/持久Pi条目及outbox确认一致，二次flush不重复，不增加子进程或模型请求；失败无output时保留error回退。初次FileEntry/SessionEntry静态类型不匹配已修正，不计业务红例。

新增两个真实Electron/Pi子进程场景write/read-only，真正工具写文件或被只读门拦截，由宿主产生accepted/blocked。旧两个业务红例9.26s：host和outbox回执相同且正确，父HTTP协作消息与父Pi日志都缺receipt。父请求用start_subagent工具集和精确child label/ID筛选，避免错取子模型请求；Pi用精确outbox message ID匹配。

修复后7文件40相关项3.05s、类型/完整Electron+CLI+UI构建/凭据扫描通过；完整7实际桌面35.12s通过（新两场景及原契约write/read-only/execution/missing-input/review五场景）。新两场景真实父wire及持久日志JSON与host/outbox逐字段相同，7次真实重开、14正常退出；新增两例重开后原child result/ack保持、消息仅一次、0新模型请求、源输入及输出SHA保持，全部fixture/自有外层根清理核对。原任务契约桌面覆盖真实执行、只读拒绝、缺输入和审阅路径，不把它们当外部提供商科学结果验证。

独立只读复核无待修问题，确认与参考正文一致、legacy及送达生命周期保持、旧实际红例有效；未自行跑测试/构建或修改文件。本地main验收：4次分步提交64926929/457c58c9/57c00756/1d6e9526，以d07c22d0合main，树7a1ecc86与分支完全相同。main7文件40项2.61s、类型/完整重建/凭据扫描及完整7实际桌面33.18s通过，无跳过/flaky。生产指纹与分支一致；精确child/message ID的父wire/Pi回执等于host/outbox、7实际重开/14正常退出、结果/ack/单次消息与输入/产物SHA保持、全部私有根清理再次核对。

本片关闭，保留分支及外部证据；总goal及完整来源矩阵继续active，不推送发布/替换正式App，未使用正式配置/凭据/研究数据。
