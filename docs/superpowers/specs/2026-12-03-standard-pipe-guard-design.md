# F14p 标准日志管道关闭保护设计

基线main adb34bd0，参考DAWN固定f8f0caab。用户已授权独立codex分支、分步提交、适当真实验收后合本地main；不推送发布或使用正式App数据。

缺口：Electron main大量console日志由启动器stdout/stderr承接，启动器先关闭读端后写入会发EPIPE。当前没有专门的标准管道监听，会进入全局异常处理/错误弹窗，启动期可能退出。参考新增guardStandardPipes并接到已有文件启动日志。

方案：新增仅依赖两个error emitter的standard-pipes.ts，给stdout/stderr各装独立处理器；只接受code=EPIPE，每条流首次关闭调用文件日志，重复错误不重复报告。其他异常原对象重新抛出，不吞网络/子进程/文件故障。返回解除监听函数；main在首条启动文件日志前装配，沿用现有安全文件日志函数，不把管道异常写回坏管道。

替代方案全局uncaughtException按EPIPE忽略会吞非标准流错误，因此不用；替换所有console会扩大范围并改变日志行为，也不用。函数接口无Electron依赖、可真实emitter和OS子进程验证，main只加导入/一处调用，不改身份/协议/依赖。

验证：先在真实隔离Electron关闭父侧两条日志读取管道，触发console写入，捕获旧全局弹框路径作为红例；不能用假emit代替此证据。单元验证stdout/stderr独立一次报告、非EPIPE原对象抛出、解除监听不影响原监听器。真实Node子进程的OS管道关闭后仍通过IPC报告存活；真实Electron记录两条文件日志、无错误弹框、继续实际会话、重启正常。fixture私有配置/DB/userData/凭据/mock服务器，日志证据仓外、finally清理。

适当相邻测试/类型构建、独立审查和本地main复验后关闭本片。Windows标准句柄和实装Finder启动器仍是未实际验证的平台边界；预览归属、ACP/Jupyter与完整差异池继续，goal active。
