# 科研 API 宿主取消退出

候选缺口：runResearchEvaluation 在取消时保留未完成报告并返回；Electron 宿主未在返回后检查 signal，可能打印完成摘要并正常退出。父 Node 未同时取消时，此状态可能沿公开入口传播为成功。

在报告返回后、成功摘要之前检查宿主 signal，进入已有失败/清理出口。保留原始研究报告与请求计数，取消返回非零，正常完成仍返回零。

先用宿主生命周期回归覆盖推理阶段 SIGINT/SIGTERM 及未取消对照，再用真实公开 Node→Electron→Pi 链验证。后者只连接拥有的 localhost HTTPS 服务，使用临时 profile 中的合成凭据及 mock keychain；仅对所属 Electron 子进程发送取消，避免父级取消保护掩盖宿主缺陷。原 profile 字节必须保持，临时宿主和请求资源须清理。整体目标仍为功能追平，不使用正式配置、凭据或科研数据，不推送发布。
