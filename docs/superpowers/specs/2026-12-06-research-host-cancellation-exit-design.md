# 科研 API 宿主取消退出

候选缺口：runResearchEvaluation 在取消时保留未完成报告并返回；Electron 宿主未在返回后检查 signal，可能打印完成摘要并正常退出。父 Node 未同时取消时，此状态可能沿公开入口传播为成功。

在报告返回后、成功摘要之前检查宿主 signal，进入已有失败/清理出口。保留原始研究报告与请求计数，取消返回非零，正常完成仍返回零。

真实 Electron 进一步确认：原生 SIGINT 可直接触发 before-quit，Node 的 SIGINT 回调未必执行。宿主需拥有本次 before-quit 处理器，阻止提前退出、合并原生退出与进程取消信号，让现有执行/请求清理完成，再移除监听并由唯一最终出口 app.exit。此属同一取消退出功能，不能仅凭模拟进程信号的回归宣称原生路径已修。

先用宿主生命周期回归覆盖推理阶段 SIGINT/SIGTERM 及未取消对照，再用真实公开 Node→Electron→Pi 链验证。后者只连接拥有的 localhost HTTPS 服务，使用临时 profile 中的合成凭据及 mock keychain；仅对所属 Electron 子进程发送取消，避免父级取消保护掩盖宿主缺陷。原 profile 字节必须保持，临时宿主和请求资源须清理。整体目标仍为功能追平，不使用正式配置、凭据或科研数据，不推送发布。
